import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/User';
import { ApiError } from '../utils/http';
import { Role } from '../utils/constants';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  area?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const signToken = (user: { _id: unknown; email: string; name: string; role: string; area?: string }) =>
  jwt.sign(
    { sub: String(user._id), email: user.email, name: user.name, role: user.role, area: user.area },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] },
  );

export const verifyToken = (token: string): AuthUser | null => {
  try {
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    return {
      id: String(payload.sub),
      email: String(payload.email || ''),
      name: String(payload.name || ''),
      role: payload.role as Role,
      area: payload.area as string | undefined,
    };
  } catch {
    return null;
  }
};

const extractToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.token;
  return cookieToken || null;
};

/** Verifies JWT, then re-loads the user so role/active changes take effect immediately. */
export const requireAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = extractToken(req);
    if (!token) throw new ApiError(401, 'Authentication required. Please log in.');
    const decoded = verifyToken(token);
    if (!decoded) throw new ApiError(401, 'Invalid or expired token. Please log in again.');
    const user = await User.findById(decoded.id).select('name email role area isActive').lean();
    if (!user || user.isActive === false) throw new ApiError(401, 'Account not found or deactivated.');
    req.user = {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role as Role,
      area: user.area,
    };
    next();
  } catch (err) {
    next(err);
  }
};

export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      const user = await User.findById(decoded.id).select('name email role area isActive').lean().catch(() => null);
      if (user && user.isActive !== false) {
        req.user = { id: String(user._id), email: user.email, name: user.name, role: user.role as Role, area: user.area };
      }
    }
  }
  next();
};

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required. Please log in.'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, `Forbidden. This action requires one of: ${roles.join(', ')}.`));
  }
  next();
};

export const isAdmin = (req: Request) => req.user?.role === 'admin' || req.user?.role === 'super-admin';
