import asyncHandler from '../utils/asyncHandler.js';
import { getAnalyticsData } from '../services/analyticsService.js';

// GET /api/analytics?today=2026-11-29&tzOffset=-330
export const getAnalytics = asyncHandler(async (req, res) => {
  const today = typeof req.query.today === 'string' ? req.query.today : new Date().toISOString().slice(0, 10);
  const tzOffset = Number.parseInt(req.query.tzOffset ?? '0', 10) || 0;

  const data = await getAnalyticsData(req.user._id, today, tzOffset);
  res.json({ success: true, ...data });
});
