import { EventEmitter } from 'events';
import fs from 'fs';
import path from 'path';
import { ClickUpClient, ClickUpTask } from './client';

export interface StatusChangeEvent {
  taskId: string;
  taskName: string;
  oldStatus: string;
  newStatus: string;
  task: ClickUpTask;
}

const STATE_FILE = path.resolve(__dirname, '..', '..', '.clickup-poll-state.json');

export class ClickUpPoller extends EventEmitter {
  private timer: ReturnType<typeof setInterval> | null = null;
  private taskStatuses: Record<string, string> = {};
  private stateFile: string;

  constructor(
    private client: ClickUpClient,
    private intervalMs: number = 300000,
    stateFile?: string,
  ) {
    super();
    this.stateFile = stateFile || STATE_FILE;
    this.loadState();
  }

  private loadState(): void {
    try {
      if (fs.existsSync(this.stateFile)) {
        this.taskStatuses = JSON.parse(fs.readFileSync(this.stateFile, 'utf-8'));
      }
    } catch {
      this.taskStatuses = {};
    }
  }

  private saveState(): void {
    try {
      fs.writeFileSync(this.stateFile, JSON.stringify(this.taskStatuses, null, 2));
    } catch {
      // Non-critical, log and continue
    }
  }

  async poll(): Promise<StatusChangeEvent[]> {
    const events: StatusChangeEvent[] = [];

    try {
      const tasks = await this.client.getTasksInList();

      for (const task of tasks) {
        const currentStatus = task.status.status.toLowerCase();
        const previousStatus = this.taskStatuses[task.id];

        if (previousStatus !== undefined && previousStatus !== currentStatus) {
          const event: StatusChangeEvent = {
            taskId: task.id,
            taskName: task.name,
            oldStatus: previousStatus,
            newStatus: currentStatus,
            task,
          };
          events.push(event);
          this.emit('statusChange', event);

          if (currentStatus === 'translation') {
            this.emit('translation', event);
          }
          if (currentStatus === 'approved') {
            this.emit('approved', event);
          }
        }

        this.taskStatuses[task.id] = currentStatus;
      }

      this.saveState();
    } catch (err) {
      this.emit('error', err);
    }

    return events;
  }

  start(): void {
    this.poll();
    this.timer = setInterval(() => this.poll(), this.intervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  trackTask(taskId: string, status: string): void {
    this.taskStatuses[taskId] = status;
    this.saveState();
  }
}
