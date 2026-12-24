import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { env } from './config/env';
import routes from './routes';
import { errorHandler, notFound } from './middleware/error';
import { uploadDir } from './services/uploads';

export const createApp = () => {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
        // Allow any localhost dev origin.
        if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  fs.mkdirSync(uploadDir, { recursive: true });
  app.use('/uploads', express.static(uploadDir));
  const placeholdersDir = [
    path.join(__dirname, '..', 'public', 'placeholders'),
    path.join(process.cwd(), 'public', 'placeholders'),
    path.join(process.cwd(), 'server', 'public', 'placeholders'),
  ].find((d) => fs.existsSync(d));
  if (placeholdersDir) app.use('/placeholders', express.static(placeholdersDir));

  app.use(
    '/api/v1',
    rateLimit({ windowMs: 15 * 60 * 1000, max: 2000, standardHeaders: true, legacyHeaders: false }),
    routes,
  );
  app.get('/', (_req, res) => {
    res.json({ success: true, data: { name: 'RainRoute Karachi API', tagline: 'Know the danger before you reach it.', docs: '/api/v1/health' } });
  });
  app.use(notFound);
  app.use(errorHandler);
  return app;
};

export default createApp;
