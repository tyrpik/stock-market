/**
 * @module server
 * @description Application entry point. Connects to Redis,
 * starts the HTTP server, and handles graceful shutdown.
 */

const Redis = require('ioredis');
const config = require('./config');
const buildApp = require('./app');

async function main() {
  const redis = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    maxRetriesPerRequest: 3,
  });

  const app = buildApp(redis);
  const server = app.listen(config.port, () => {
    console.log(`Listening on port ${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down gracefully`);
    server.close(() => {
      redis.quit().finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Fatal error', err);
  process.exit(1);
});