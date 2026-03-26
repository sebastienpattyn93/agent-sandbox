import fetch from 'isomorphic-fetch';

export interface SharePointConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  siteId: string;
  driveId: string;
  folderPath: string;
}

export interface UploadResult {
  id: string;
  name: string;
  webUrl: string;
  size: number;
}

const SIMPLE_UPLOAD_LIMIT = 4 * 1024 * 1024; // 4MB

export class SharePointClient {
  private accessToken: string | null = null;
  private tokenExpiry = 0;

  constructor(private cfg: SharePointConfig) {}

  private async getToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const url = `https://login.microsoftonline.com/${this.cfg.tenantId}/oauth2/v2.0/token`;
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.cfg.clientId,
      client_secret: this.cfg.clientSecret,
      scope: 'https://graph.microsoft.com/.default',
    });

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) {
      throw new Error(`Token request failed: ${res.status} ${await res.text()}`);
    }

    const data = await res.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken!;
  }

  private graphUrl(path: string): string {
    return `https://graph.microsoft.com/v1.0/sites/${this.cfg.siteId}/drives/${this.cfg.driveId}${path}`;
  }

  async uploadFile(fileName: string, content: Buffer): Promise<UploadResult> {
    const token = await this.getToken();
    const folderPath = this.cfg.folderPath.replace(/^\//, '').replace(/\/$/, '');
    const itemPath = `${folderPath}/${fileName}`;

    if (content.length <= SIMPLE_UPLOAD_LIMIT) {
      return this.simpleUpload(token, itemPath, content);
    }
    return this.resumableUpload(token, itemPath, content);
  }

  private async simpleUpload(token: string, itemPath: string, content: Buffer): Promise<UploadResult> {
    const url = this.graphUrl(`/root:/${encodeURIComponent(itemPath)}:/content`);
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
      },
      body: content,
    });

    if (!res.ok) {
      throw new Error(`Upload failed: ${res.status} ${await res.text()}`);
    }

    const data = await res.json();
    return { id: data.id, name: data.name, webUrl: data.webUrl, size: data.size };
  }

  private async resumableUpload(token: string, itemPath: string, content: Buffer): Promise<UploadResult> {
    const sessionUrl = this.graphUrl(`/root:/${encodeURIComponent(itemPath)}:/createUploadSession`);
    const sessionRes = await fetch(sessionUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        item: { '@microsoft.graph.conflictBehavior': 'replace' },
      }),
    });

    if (!sessionRes.ok) {
      throw new Error(`Upload session failed: ${sessionRes.status} ${await sessionRes.text()}`);
    }

    const session = await sessionRes.json();
    const uploadUrl = session.uploadUrl;

    const chunkSize = 10 * 1024 * 1024; // 10MB chunks
    let offset = 0;
    let result: UploadResult | null = null;

    while (offset < content.length) {
      const end = Math.min(offset + chunkSize, content.length);
      const chunk = content.slice(offset, end);

      const chunkRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Length': chunk.length.toString(),
          'Content-Range': `bytes ${offset}-${end - 1}/${content.length}`,
        },
        body: chunk,
      });

      if (chunkRes.status === 200 || chunkRes.status === 201) {
        const data = await chunkRes.json();
        result = { id: data.id, name: data.name, webUrl: data.webUrl, size: data.size };
      } else if (chunkRes.status !== 202) {
        throw new Error(`Chunk upload failed: ${chunkRes.status} ${await chunkRes.text()}`);
      }

      offset = end;
    }

    if (!result) {
      throw new Error('Resumable upload completed without final response');
    }
    return result;
  }

  async downloadFile(itemId: string): Promise<Buffer> {
    const token = await this.getToken();
    const url = this.graphUrl(`/items/${itemId}/content`);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      throw new Error(`Download failed: ${res.status}`);
    }

    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }
}
