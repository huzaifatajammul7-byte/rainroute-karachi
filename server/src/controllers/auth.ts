import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { User } from '../models/User';
import { signToken } from '../middleware/auth';
import { ApiError, asyncHandler, ok } from '../utils/http';
import { loginSchema, registerSchema, updateMeSchema } from '../validators/schemas';
import { audit } from '../services/notify';
import { env } from '../config/env';

const publicUser = (u: InstanceType<typeof User> | Record<string, unknown>) => {
  const obj = typeof (u as InstanceType<typeof User>).toObject === 'function'
    ? (u as InstanceType<typeof User>).toObject()
    : { ...(u as Record<string, unknown>) };
  delete (obj as Record<string, unknown>).passwordHash;
  return obj;
};

const sendAuth = (res: Response, user: InstanceType<typeof User>, status = 200) => {
  const token = signToken(user);
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: env.isProduction ? 'none' : 'lax',
    secure: env.isProduction,
    maxAge: 7 * 24 * 3600 * 1000,
    path: '/',
  });
  ok(res, { user: publicUser(user), token }, status);
};

export const register = asyncHandler(async (req: Request, res: Response) => {
  const body = registerSchema.parse(req.body);
  const existing = await User.findOne({ email: body.email }).lean();
  if (existing) throw new ApiError(409, 'An account with this email already exists. Please log in.');
  const passwordHash = await bcrypt.hash(body.password, 12);
  // Role is always citizen on public registration — never trust client-supplied roles.
  const user = await User.create({ ...body, passwordHash, role: 'citizen' });
  await audit({ actorId: String(user._id), actorEmail: user.email, action: 'auth.register', entity: 'User', entityId: String(user._id), ip: req.ip });
  sendAuth(res, user, 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const body = loginSchema.parse(req.body);
  const user = await User.findOne({ email: body.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (user.isActive === false) throw new ApiError(403, 'This account has been deactivated. Contact an admin.');
  sendAuth(res, user);
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie('token', { path: '/' });
  ok(res, { message: 'Logged out.' });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) throw new ApiError(404, 'User not found.');
  ok(res, { user: publicUser(user) });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const body = updateMeSchema.parse(req.body);
  const user = await User.findById(req.user!.id);
  if (!user) throw new ApiError(404, 'User not found.');
  Object.assign(user, body);
  await user.save();
  ok(res, { user: publicUser(user) });
});

export { publicUser };
