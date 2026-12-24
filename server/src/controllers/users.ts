import { Request, Response } from 'express';
import { User } from '../models/User';
import { Report } from '../models/Report';
import { ApiError, asyncHandler, ok } from '../utils/http';
import { savedRouteSchema } from '../validators/schemas';
import { publicUser } from './auth';

export const myStats = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const [total, verified, resolved, active] = await Promise.all([
    Report.countDocuments({ user: userId }),
    Report.countDocuments({ user: userId, status: { $in: ['verified', 'assigned', 'in-progress', 'resolved'] } }),
    Report.countDocuments({ user: userId, status: 'resolved' }),
    Report.countDocuments({ user: userId, status: { $in: ['pending', 'verified', 'assigned', 'in-progress'] } }),
  ]);
  ok(res, { totalReports: total, verifiedReports: verified, resolvedReports: resolved, activeReports: active });
});

export const listSavedRoutes = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id).select('savedRoutes').lean();
  if (!user) throw new ApiError(404, 'User not found.');
  ok(res, { savedRoutes: user.savedRoutes || [] });
});

export const createSavedRoute = asyncHandler(async (req: Request, res: Response) => {
  const body = savedRouteSchema.parse(req.body);
  const user = await User.findById(req.user!.id);
  if (!user) throw new ApiError(404, 'User not found.');
  user.savedRoutes.push(body);
  await user.save();
  ok(res, { savedRoute: user.savedRoutes[user.savedRoutes.length - 1], savedRoutes: user.savedRoutes }, 201);
});

export const deleteSavedRoute = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) throw new ApiError(404, 'User not found.');
  const before = user.savedRoutes.length;
  user.savedRoutes = user.savedRoutes.filter((r) => String(r._id) !== req.params.id);
  if (user.savedRoutes.length === before) throw new ApiError(404, 'Saved route not found.');
  await user.save();
  ok(res, { savedRoutes: user.savedRoutes });
});

export { publicUser };
