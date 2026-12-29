import express from 'express';
import helmet from 'helmet';
import { apiRouter } from './Routes/index.js';
import { errorHandler } from './common/index.js';
import { isReady } from './database/index.js';

export function createApp(config) {
  const app = express();
  app.locals.config = config;
  app.set('trust proxy', config.proxyHops);
  app.disable('etag');
  app.use(helmet({ strictTransportSecurity: config.secure ? {} : false }));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/health', async (req, res) => {
    const ready = await isReady(config);
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
  });
  app.use('/api', apiRouter());
  app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
  app.use(errorHandler);
  return app;
}
