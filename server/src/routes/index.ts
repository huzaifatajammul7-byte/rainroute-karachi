import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth';
import { uploadImage } from '../middleware/upload';
import * as auth from '../controllers/auth';
import * as users from '../controllers/users';
import * as reports from '../controllers/reports';
import * as misc from '../controllers/misc';
import * as admin from '../controllers/admin';
import * as officer from '../controllers/officer';
import { planRoute } from '../controllers/routesPlan';

const router = Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false });
const writeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false });
const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false });

router.get('/health', misc.health);

/* Auth & profile */
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);
router.patch('/users/me', requireAuth, auth.updateMe);
router.get('/users/me/stats', requireAuth, users.myStats);
router.get('/users/me/saved-routes', requireAuth, users.listSavedRoutes);
router.post('/users/me/saved-routes', requireAuth, writeLimiter, users.createSavedRoute);
router.delete('/users/me/saved-routes/:id', requireAuth, users.deleteSavedRoute);

/* Reports (nearby before :id) */
router.get('/reports/nearby', optionalAuth, reports.nearbyReports);
router.get('/reports', optionalAuth, reports.listReports);
router.get('/reports/:id', optionalAuth, reports.getReport);
router.post('/reports', requireAuth, writeLimiter, uploadImage.single('image'), reports.createReport);
router.patch('/reports/:id', requireAuth, writeLimiter, reports.updateReport);
router.delete('/reports/:id', requireAuth, reports.deleteReport);
router.post('/reports/:id/verify', requireAuth, writeLimiter, reports.verifyReport);

/* Analytics, alerts, areas */
router.get('/analytics/overview', misc.analyticsOverview);
router.get('/alerts', misc.listAlerts);
router.post('/alerts', requireAuth, requireRole('admin', 'super-admin'), writeLimiter, misc.createAlert);
router.get('/areas', misc.listAreas);

/* Notifications */
router.get('/notifications', requireAuth, misc.listNotifications);
router.patch('/notifications/read-all', requireAuth, misc.markAllNotificationsRead);
router.patch('/notifications/:id/read', requireAuth, misc.markNotificationRead);

/* Uploads & AI */
router.post('/uploads', requireAuth, writeLimiter, uploadImage.single('image'), misc.upload);
router.post('/ai/analyze', requireAuth, aiLimiter, uploadImage.single('image'), misc.aiAnalyze);
router.get('/ai/daily-summary', requireAuth, requireRole('admin', 'super-admin'), misc.aiDailySummary);

/* Safe-route intelligence */
router.post('/routes/plan', writeLimiter, planRoute);

/* Admin */
const adminOnly = [requireAuth, requireRole('admin', 'super-admin')] as const;
router.get('/admin/reports', ...adminOnly, admin.adminListReports);
router.patch('/admin/reports/:id/status', ...adminOnly, admin.adminUpdateStatus);
router.post('/admin/reports/:id/assign', ...adminOnly, admin.adminAssign);
router.get('/admin/users', ...adminOnly, admin.adminListUsers);
router.patch('/admin/users/:id/role', ...adminOnly, admin.adminUpdateRole);
router.get('/admin/officers', ...adminOnly, admin.adminListOfficers);
router.get('/admin/audit-logs', ...adminOnly, admin.adminAuditLogs);
router.get('/admin/analytics', ...adminOnly, admin.adminAnalytics);

/* Field officer */
const officerOnly = [requireAuth, requireRole('field-officer', 'admin', 'super-admin')] as const;
router.get('/officer/assignments', ...officerOnly, officer.listAssignments);
router.patch('/officer/assignments/:id', ...officerOnly, officer.updateAssignment);

export default router;
