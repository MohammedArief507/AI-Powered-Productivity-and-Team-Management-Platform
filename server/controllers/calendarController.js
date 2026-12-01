import asyncHandler from '../utils/asyncHandler.js';
import { getCalendarData } from '../services/calendarService.js';

// GET /api/calendar?from=2026-11-29&to=2027-01-09&today=2026-12-10
export const getCalendar = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const today = typeof req.query.today === 'string' ? req.query.today : new Date().toISOString().slice(0, 10);

  const data = await getCalendarData(req.user._id, from, to, today);
  res.json({ success: true, ...data });
});
