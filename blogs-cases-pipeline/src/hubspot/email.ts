import nodemailer from 'nodemailer';

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
}

export interface NotificationParams {
  to: string;
  blogPostTitle: string;
  previewUrl: string;
}

export function buildChecklistHtml(params: NotificationParams): string {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2>Blog Post Ready for Review</h2>
  <p>A new blog post has been created in HubSpot and needs your attention:</p>
  <h3>${params.blogPostTitle}</h3>

  <h4>To-Do Checklist:</h4>
  <ul style="list-style: none; padding: 0;">
    <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
      <input type="checkbox" disabled> Check HubSpot preview URL:
      <a href="${params.previewUrl}">${params.previewUrl}</a>
    </li>
    <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
      <input type="checkbox" disabled> Create visual/banner for the blog post
    </li>
  </ul>

  <p style="color: #666; font-size: 12px; margin-top: 20px;">
    This is an automated notification from the Blogs/Cases Automation Pipeline.
  </p>
</body>
</html>`;
}

export async function sendNotification(
  smtpConfig: SmtpConfig,
  params: NotificationParams,
): Promise<{ messageId: string }> {
  const transporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.port === 465,
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
    },
  });

  const html = buildChecklistHtml(params);

  const info = await transporter.sendMail({
    from: smtpConfig.user,
    to: params.to,
    subject: `Action Required: Blog Post "${params.blogPostTitle}" Ready for Review`,
    html,
  });

  return { messageId: info.messageId };
}
