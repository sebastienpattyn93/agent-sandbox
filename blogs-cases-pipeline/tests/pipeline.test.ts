import { Pipeline, PipelineConfig } from '../src/pipeline';

const testConfig: PipelineConfig = {
  sharepoint: {
    tenantId: 'test-tenant',
    clientId: 'test-client',
    clientSecret: 'test-secret',
    siteId: 'test-site',
    driveId: 'test-drive',
    folderPath: '/Blogs & Cases',
  },
  watchFolder: '/tmp/test-watch-pipeline',
  clickup: {
    apiToken: 'test-token',
    listId: 'test-list',
    assigneeId: '12345',
    pollInterval: 300000,
  },
  hubspot: {
    accessToken: 'test-hubspot-token',
    blogGroupId: 'test-group',
  },
  smtp: {
    host: 'smtp.test.com',
    port: 587,
    user: 'test@test.com',
    pass: 'testpass',
  },
  notifyEmail: 'maxime@test.com',
  googleTranslateApiKey: 'test-api-key',
};

describe('Pipeline', () => {
  it('creates a pipeline instance with valid config', () => {
    const pipeline = new Pipeline(testConfig);
    expect(pipeline).toBeInstanceOf(Pipeline);
  });

  it('accepts a custom translate function', () => {
    const customTranslate = async (text: string, _src: string, _tgt: string) => `translated: ${text}`;
    const pipeline = new Pipeline(testConfig, customTranslate);
    expect(pipeline).toBeInstanceOf(Pipeline);
  });

  it('can call stop without starting', async () => {
    const pipeline = new Pipeline(testConfig);
    await expect(pipeline.stop()).resolves.not.toThrow();
  });
});
