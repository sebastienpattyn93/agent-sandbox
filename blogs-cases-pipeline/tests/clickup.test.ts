import { ClickUpPoller, StatusChangeEvent } from '../src/clickup/poller';
import { ClickUpClient, ClickUpTask } from '../src/clickup/client';
import path from 'path';
import fs from 'fs';

// Mock ClickUp client
class MockClickUpClient {
  tasks: ClickUpTask[] = [];

  async getTasksInList(): Promise<ClickUpTask[]> {
    return this.tasks;
  }

  setTasks(tasks: ClickUpTask[]): void {
    this.tasks = tasks;
  }
}

function makeTask(id: string, name: string, status: string): ClickUpTask {
  return {
    id,
    name,
    status: { status },
    url: `https://app.clickup.com/t/${id}`,
  };
}

describe('ClickUpPoller', () => {
  let mockClient: MockClickUpClient;
  let poller: ClickUpPoller;
  const stateFile = path.join(__dirname, '.test-poll-state.json');

  beforeEach(() => {
    mockClient = new MockClickUpClient();
    if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    poller = new ClickUpPoller(mockClient as unknown as ClickUpClient, 60000, stateFile);
  });

  afterEach(() => {
    poller.stop();
    if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
  });

  it('detects status changes', async () => {
    const events: StatusChangeEvent[] = [];
    poller.on('statusChange', (e: StatusChangeEvent) => events.push(e));

    mockClient.setTasks([makeTask('1', 'Blog A', 'to do')]);
    await poller.poll();
    expect(events).toHaveLength(0);

    mockClient.setTasks([makeTask('1', 'Blog A', 'in progress')]);
    await poller.poll();
    expect(events).toHaveLength(1);
    expect(events[0].oldStatus).toBe('to do');
    expect(events[0].newStatus).toBe('in progress');
  });

  it('emits translation event', async () => {
    const events: StatusChangeEvent[] = [];
    poller.on('translation', (e: StatusChangeEvent) => events.push(e));

    mockClient.setTasks([makeTask('2', 'Blog B', 'in progress')]);
    await poller.poll();

    mockClient.setTasks([makeTask('2', 'Blog B', 'translation')]);
    await poller.poll();
    expect(events).toHaveLength(1);
    expect(events[0].newStatus).toBe('translation');
  });

  it('emits approved event', async () => {
    const events: StatusChangeEvent[] = [];
    poller.on('approved', (e: StatusChangeEvent) => events.push(e));

    mockClient.setTasks([makeTask('3', 'Blog C', 'review')]);
    await poller.poll();

    mockClient.setTasks([makeTask('3', 'Blog C', 'approved')]);
    await poller.poll();
    expect(events).toHaveLength(1);
  });

  it('persists state across instances', async () => {
    mockClient.setTasks([makeTask('4', 'Blog D', 'to do')]);
    await poller.poll();
    poller.stop();

    // Create new poller instance with same state file
    const poller2 = new ClickUpPoller(mockClient as unknown as ClickUpClient, 60000, stateFile);
    const events: StatusChangeEvent[] = [];
    poller2.on('statusChange', (e: StatusChangeEvent) => events.push(e));

    // Same status - no event
    await poller2.poll();
    expect(events).toHaveLength(0);

    // Changed status - event
    mockClient.setTasks([makeTask('4', 'Blog D', 'in progress')]);
    await poller2.poll();
    expect(events).toHaveLength(1);
    poller2.stop();
  });

  it('tracks manually added tasks', async () => {
    poller.trackTask('5', 'to do');

    const events: StatusChangeEvent[] = [];
    poller.on('statusChange', (e: StatusChangeEvent) => events.push(e));

    mockClient.setTasks([makeTask('5', 'Blog E', 'in progress')]);
    await poller.poll();
    expect(events).toHaveLength(1);
  });
});
