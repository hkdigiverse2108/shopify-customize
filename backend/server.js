// Modified for BlockNest Local Studio on 29 December 2026.
import {startLive} from './src/release/hosting.js';
import { startJobs } from "./src/store/notifications.js";
import mongoose from 'mongoose';
import { createApp } from './src/index.js';
import { initApp } from './src/helper/startup.js';

async function start() {
  const config = await initApp();
  startJobs(config);
  const live=startLive(config);
  const server = createApp(config).listen(config.port, process.env.BN_LOOPBACK==='1'?'127.0.0.1':'0.0.0.0', () => {
    console.log('BlockNest API listening on port', config.port);
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  function shutdown() {
    live.close();
    const deadline = setTimeout(() => process.exit(1), 10_000);
    deadline.unref();
    server.close(async () => {
      await mongoose.disconnect();
      clearTimeout(deadline);
    });
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

start().catch(async error => {
  const reason = error.message.startsWith('Invalid configuration') ? error.message : error.name;
  console.error('BlockNest could not start. Check MongoDB and upload directory settings.', reason);
  await mongoose.disconnect();
  process.exitCode = 1;
});
