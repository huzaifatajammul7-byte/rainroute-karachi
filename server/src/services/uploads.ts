import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Request } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { cloudinaryConfigured, env } from '../config/env';
import { absoluteUrl } from '../utils/http';

export const uploadDir = process.env.VERCEL ? '/tmp/rrk-uploads' : path.join(__dirname, '..', '..', 'uploads');

const extFor = (mime: string) =>
  ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' } as Record<string, string>)[mime] || '.jpg';

export interface UploadResult { url: string; provider: 'cloudinary' | 'local' }

/** Uploads an in-memory image buffer to Cloudinary when configured, else local disk (/uploads). */
export const storeImage = async (req: Request, file: Express.Multer.File): Promise<UploadResult> => {
  if (cloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'rainroute-karachi', resource_type: 'image' },
        (err, res) => (err || !res ? reject(err || new Error('Cloudinary upload failed')) : resolve(res as { secure_url: string })),
      );
      stream.end(file.buffer);
    });
    return { url: result.secure_url, provider: 'cloudinary' };
  }

  await fs.promises.mkdir(uploadDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extFor(file.mimetype)}`;
  await fs.promises.writeFile(path.join(uploadDir, filename), file.buffer);
  return { url: absoluteUrl(req, `/uploads/${filename}`), provider: 'local' };
};
