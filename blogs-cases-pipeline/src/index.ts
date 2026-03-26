import { config } from './config';
import { Pipeline } from './pipeline';

async function main(): Promise<void> {
  console.log('=== Blogs/Cases Automation Pipeline ===\n');

  const pipeline = new Pipeline(config);

  // Graceful shutdown
  const shutdown = async () => {
    console.log('\n[Main] Shutting down...');
    await pipeline.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await pipeline.start();
  console.log('\n[Main] Pipeline is running. Press Ctrl+C to stop.\n');
}

main().catch((err) => {
  console.error('[Main] Fatal error:', err);
  process.exit(1);
});
