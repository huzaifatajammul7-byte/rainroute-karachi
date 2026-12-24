import { NextFunction, Request, RequestHandler, Response } from 'express';

export class ApiError extends Error {
  status: number;
  errors?: unknown;
  constructor(status: number, message: string, errors?: unknown) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { Promise.resolve(fn(req, res, next)).catch(next); };

export const ok = (res: Response, data: unknown, status = 200, meta?: unknown) => {
  res.status(status).json({ success: true, data, ...(meta !== undefined ? { meta } : {}) });
};

export const pagination = (req: Request) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
};

export const pageMeta = (total: number, page: number, limit: number) => ({
  total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)),
});

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const absoluteUrl = (req: Request, path: string) => {
  const { env } = require('../config/env') as typeof import('../config/env');
  if (env.publicBaseUrl) return `${env.publicBaseUrl}${path}`;
  return `${req.protocol}://${req.get('host')}${path}`;
};
