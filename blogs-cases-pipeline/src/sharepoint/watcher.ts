import chokidar from 'chokidar';
import fs from 'fs';
import path from 'path';
import { EventEmitter } from 'events';

export interface FileEvent {
  filePath: string;
  fileName: string;
  content: Buffer;
}

const SUPPORTED_EXTENSIONS = new Set(['.docx', '.doc', '.pdf']);

export class FolderWatcher extends EventEmitter {
  private watcher: chokidar.FSWatcher | null = null;

  constructor(private watchPath: string) {
    super();
  }

  start(): void {
    if (!fs.existsSync(this.watchPath)) {
      fs.mkdirSync(this.watchPath, { recursive: true });
    }

    this.watcher = chokidar.watch(this.watchPath, {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 2000, pollInterval: 100 },
    });

    this.watcher.on('add', (filePath: string) => {
      const ext = path.extname(filePath).toLowerCase();
      if (!SUPPORTED_EXTENSIONS.has(ext)) return;

      const content = fs.readFileSync(filePath);
      const fileName = path.basename(filePath);
      const event: FileEvent = { filePath, fileName, content };
      this.emit('file', event);
    });

    this.watcher.on('error', (err: Error) => {
      this.emit('error', err);
    });
  }

  async stop(): Promise<void> {
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }
  }
}
