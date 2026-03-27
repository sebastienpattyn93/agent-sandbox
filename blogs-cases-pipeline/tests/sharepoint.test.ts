import { FolderWatcher, FileEvent } from '../src/sharepoint/watcher';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('FolderWatcher', () => {
  let tmpDir: string;
  let watcher: FolderWatcher;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'watcher-test-'));
    watcher = new FolderWatcher(tmpDir);
  });

  afterEach(async () => {
    await watcher.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('creates watch directory if it does not exist', () => {
    const newDir = path.join(tmpDir, 'subdir');
    const w = new FolderWatcher(newDir);
    w.start();
    expect(fs.existsSync(newDir)).toBe(true);
    w.stop();
  });

  it('emits file event for .docx files', (done) => {
    watcher.start();

    watcher.on('file', (event: FileEvent) => {
      expect(event.fileName).toBe('test.docx');
      expect(event.content).toBeInstanceOf(Buffer);
      done();
    });

    // Give chokidar time to initialize
    setTimeout(() => {
      fs.writeFileSync(path.join(tmpDir, 'test.docx'), 'test content');
    }, 500);
  }, 10000);

  it('ignores non-supported file types', (done) => {
    watcher.start();

    const handler = jest.fn();
    watcher.on('file', handler);

    setTimeout(() => {
      fs.writeFileSync(path.join(tmpDir, 'test.txt'), 'test content');
    }, 500);

    setTimeout(() => {
      expect(handler).not.toHaveBeenCalled();
      done();
    }, 4000);
  }, 10000);
});
