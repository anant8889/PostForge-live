require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startScheduler, stopScheduler } = require('./jobs/scheduler');

const PORT = process.env.PORT || 4000;

async function main() {
  await connectDB();
  startScheduler();

  const server = app.listen(PORT, () => {
    console.log(`[server] PostForge API listening on port ${PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    stopScheduler();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] fatal startup error', err);
  process.exit(1);
});
