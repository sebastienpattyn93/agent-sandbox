import path from 'path';
import { SharePointClient } from './sharepoint/client';
import { FolderWatcher, FileEvent } from './sharepoint/watcher';
import { analyzeSeo } from './seo/analyzer';
import { generateSeoReport } from './seo/report';
import { ClickUpClient } from './clickup/client';
import { ClickUpPoller, StatusChangeEvent } from './clickup/poller';
import { translateDocument, translatedFileName, googleTranslate, TranslateFn } from './translation/translator';
import { extractTextFromDocx } from './seo/analyzer';
import { HubSpotClient } from './hubspot/client';
import { sendNotification, SmtpConfig } from './hubspot/email';
import { Document, Packer, Paragraph } from 'docx';

export interface PipelineConfig {
  sharepoint: {
    tenantId: string;
    clientId: string;
    clientSecret: string;
    siteId: string;
    driveId: string;
    folderPath: string;
  };
  watchFolder: string;
  clickup: {
    apiToken: string;
    listId: string;
    assigneeId: string;
    pollInterval: number;
  };
  hubspot: {
    accessToken: string;
    blogGroupId: string;
  };
  smtp: SmtpConfig;
  notifyEmail: string;
  googleTranslateApiKey: string;
}

// Track association between ClickUp task IDs and their SharePoint document info
interface TrackedDocument {
  taskId: string;
  fileName: string;
  sharePointItemId: string;
  text: string;
}

export class Pipeline {
  private sharePointClient: SharePointClient;
  private clickUpClient: ClickUpClient;
  private hubSpotClient: HubSpotClient;
  private watcher: FolderWatcher;
  private poller: ClickUpPoller;
  private trackedDocs: Map<string, TrackedDocument> = new Map();
  private translateFn: TranslateFn;

  constructor(private cfg: PipelineConfig, translateFn?: TranslateFn) {
    this.sharePointClient = new SharePointClient(cfg.sharepoint);
    this.clickUpClient = new ClickUpClient(cfg.clickup);
    this.hubSpotClient = new HubSpotClient(cfg.hubspot);
    this.watcher = new FolderWatcher(cfg.watchFolder);
    this.poller = new ClickUpPoller(this.clickUpClient, cfg.clickup.pollInterval);

    this.translateFn = translateFn || ((text, src, tgt) =>
      googleTranslate(text, src, tgt, cfg.googleTranslateApiKey)
    );
  }

  async start(): Promise<void> {
    console.log('[Pipeline] Starting Blogs/Cases Automation Pipeline...');

    // Stage 1: Watch for new files
    this.watcher.on('file', (event: FileEvent) => this.handleNewFile(event));
    this.watcher.start();
    console.log(`[Pipeline] Watching folder: ${this.cfg.watchFolder}`);

    // Stage 4 & 5: Poll ClickUp for status changes
    this.poller.on('translation', (event: StatusChangeEvent) => this.handleTranslation(event));
    this.poller.on('approved', (event: StatusChangeEvent) => this.handleApproved(event));
    this.poller.on('error', (err: Error) => console.error('[Pipeline] Poller error:', err.message));
    this.poller.start();
    console.log('[Pipeline] ClickUp polling started');
  }

  async stop(): Promise<void> {
    await this.watcher.stop();
    this.poller.stop();
    console.log('[Pipeline] Stopped');
  }

  async handleNewFile(event: FileEvent): Promise<void> {
    console.log(`[Pipeline] New file detected: ${event.fileName}`);

    try {
      // Stage 1: Upload to SharePoint
      console.log(`[Pipeline] Uploading ${event.fileName} to SharePoint...`);
      const uploadResult = await this.sharePointClient.uploadFile(event.fileName, event.content);
      console.log(`[Pipeline] Uploaded: ${uploadResult.webUrl}`);

      // Stage 2: SEO Analysis (for .docx files)
      let seoSummary = '';
      if (event.fileName.endsWith('.docx')) {
        console.log('[Pipeline] Running SEO analysis...');
        const analysis = await analyzeSeo(event.content);
        const report = await generateSeoReport(analysis, event.fileName);

        const reportName = event.fileName.replace('.docx', '_SEO_Report.docx');
        await this.sharePointClient.uploadFile(reportName, report);
        console.log(`[Pipeline] SEO report uploaded: ${reportName}`);

        seoSummary = `\n\nSEO Summary:\n- Readability: ${analysis.readabilityScore} (${analysis.readabilityGrade})\n- Keywords: ${analysis.keywords.slice(0, 5).join(', ')}\n- Suggestions: ${analysis.suggestions.length} items`;
      }

      // Stage 3: Create ClickUp task
      console.log('[Pipeline] Creating ClickUp task...');
      const now = Date.now();
      const deadline = now + 24 * 60 * 60 * 1000; // +1 day

      const task = await this.clickUpClient.createTask({
        name: `Blog/Case: ${event.fileName}`,
        description: `New blog/case document uploaded: ${event.fileName}\nSharePoint: ${uploadResult.webUrl}${seoSummary}`,
        assignees: [parseInt(this.cfg.clickup.assigneeId, 10)],
        dueDate: deadline,
      });

      console.log(`[Pipeline] ClickUp task created: ${task.url}`);

      // Track the document for later stages
      let text = '';
      if (event.fileName.endsWith('.docx')) {
        text = await extractTextFromDocx(event.content);
      }

      this.trackedDocs.set(task.id, {
        taskId: task.id,
        fileName: event.fileName,
        sharePointItemId: uploadResult.id,
        text,
      });

      // Register task in poller
      this.poller.trackTask(task.id, task.status.status.toLowerCase());
    } catch (err) {
      console.error(`[Pipeline] Error processing ${event.fileName}:`, err);
    }
  }

  async handleTranslation(event: StatusChangeEvent): Promise<void> {
    console.log(`[Pipeline] Translation triggered for task: ${event.taskName}`);

    const doc = this.trackedDocs.get(event.taskId);
    if (!doc) {
      console.warn(`[Pipeline] No tracked document for task ${event.taskId}`);
      return;
    }

    try {
      let text = doc.text;
      if (!text) {
        // Try to download and extract text from SharePoint
        const content = await this.sharePointClient.downloadFile(doc.sharePointItemId);
        text = await extractTextFromDocx(content);
      }

      console.log('[Pipeline] Translating document...');
      const result = await translateDocument(text, this.translateFn);
      console.log(`[Pipeline] Source language detected: ${result.sourceLanguage}`);

      // Upload each translation as a .docx to SharePoint
      for (const translation of result.translations) {
        const translatedDoc = new Document({
          sections: [{
            children: translation.translatedText.split('\n').map(
              line => new Paragraph({ text: line })
            ),
          }],
        });

        const buffer = Buffer.from(await Packer.toBuffer(translatedDoc));
        const fileName = translatedFileName(doc.fileName, translation.languageCode);
        await this.sharePointClient.uploadFile(fileName, buffer);
        console.log(`[Pipeline] Uploaded translation: ${fileName}`);
      }
    } catch (err) {
      console.error(`[Pipeline] Translation error for task ${event.taskId}:`, err);
    }
  }

  async handleApproved(event: StatusChangeEvent): Promise<void> {
    console.log(`[Pipeline] Approved triggered for task: ${event.taskName}`);

    const doc = this.trackedDocs.get(event.taskId);
    if (!doc) {
      console.warn(`[Pipeline] No tracked document for task ${event.taskId}`);
      return;
    }

    try {
      // Find the English translation text
      let englishText = doc.text;
      if (!englishText) {
        const content = await this.sharePointClient.downloadFile(doc.sharePointItemId);
        englishText = await extractTextFromDocx(content);
      }

      // Create HubSpot blog post
      console.log('[Pipeline] Creating HubSpot blog post...');
      const blogTitle = doc.fileName.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ');
      const blogPost = await this.hubSpotClient.createBlogPost({
        name: blogTitle,
        contentGroupId: this.cfg.hubspot.blogGroupId,
        postBody: `<div>${englishText.split('\n').map(p => `<p>${p}</p>`).join('')}</div>`,
        state: 'DRAFT',
      });

      console.log(`[Pipeline] HubSpot blog post created: ${blogPost.previewUrl}`);

      // Send notification email
      console.log('[Pipeline] Sending notification email...');
      await sendNotification(this.cfg.smtp, {
        to: this.cfg.notifyEmail,
        blogPostTitle: blogTitle,
        previewUrl: blogPost.previewUrl,
      });

      console.log('[Pipeline] Notification email sent');
    } catch (err) {
      console.error(`[Pipeline] Approved handler error for task ${event.taskId}:`, err);
    }
  }
}
