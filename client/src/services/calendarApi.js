import api from './api.js';
import { todayString } from '../utils/dates.js';

// from and to are the first and last day of the calendar grid, like "2026-11-29"
export const getCalendar = (from, to) => api.get('/calendar', { params: { from, to, today: todayString() } });
