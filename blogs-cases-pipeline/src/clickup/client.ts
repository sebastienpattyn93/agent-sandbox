import fetch from 'isomorphic-fetch';

export interface ClickUpConfig {
  apiToken: string;
  listId: string;
  assigneeId: string;
}

export interface ClickUpTask {
  id: string;
  name: string;
  status: { status: string };
  url: string;
  custom_fields?: Array<{ id: string; name: string; value: unknown }>;
}

export interface CreateTaskParams {
  name: string;
  description: string;
  assignees: number[];
  dueDate: number; // Unix timestamp in ms
  status?: string;
}

export class ClickUpClient {
  private baseUrl = 'https://api.clickup.com/api/v2';

  constructor(private cfg: ClickUpConfig) {}

  private headers(): Record<string, string> {
    return {
      Authorization: this.cfg.apiToken,
      'Content-Type': 'application/json',
    };
  }

  async createTask(params: CreateTaskParams): Promise<ClickUpTask> {
    const url = `${this.baseUrl}/list/${this.cfg.listId}/task`;
    const body = {
      name: params.name,
      description: params.description,
      assignees: params.assignees,
      due_date: params.dueDate,
      due_date_time: true,
      status: params.status || 'to do',
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`ClickUp createTask failed: ${res.status} ${await res.text()}`);
    }

    return res.json();
  }

  async getTask(taskId: string): Promise<ClickUpTask> {
    const url = `${this.baseUrl}/task/${taskId}`;
    const res = await fetch(url, { headers: this.headers() });

    if (!res.ok) {
      throw new Error(`ClickUp getTask failed: ${res.status}`);
    }

    return res.json();
  }

  async getTasksInList(): Promise<ClickUpTask[]> {
    const url = `${this.baseUrl}/list/${this.cfg.listId}/task?include_closed=true`;
    const res = await fetch(url, { headers: this.headers() });

    if (!res.ok) {
      throw new Error(`ClickUp getTasksInList failed: ${res.status}`);
    }

    const data = await res.json();
    return data.tasks || [];
  }
}
