import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';
import { ApiError } from '../utils/http';

export const notFound = (req: Request, res: Response) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5MB or smaller.' : `Upload error: ${err.message}`;
    return res.status(400).json({ success: false, message });
  }
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
      ...(err.errors !== undefined ? { errors: err.errors } : {}),
    });
  }
  const e = err as { name?: string; code?: number; message?: string };
  if (e?.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: e.message || 'Validation failed.' });
  }
  if (e?.code === 11000) {
    return res.status(409).json({ success: false, message: 'A record with this unique value already exists.' });
  }
  if (e?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier.' });
  }
  console.error('[RainRoute] Unhandled error:', err);
  return res.status(500).json({ success: false, message: 'Internal server error. Please try again.' });
};
