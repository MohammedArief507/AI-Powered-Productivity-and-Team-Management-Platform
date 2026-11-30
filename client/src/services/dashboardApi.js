import api from './api.js';
import { todayString } from '../utils/dates.js';

// The browser sends its own date and time zone so "today", "overdue"
// and the weekly chart match what the user sees on their clock.
export const getDashboard = () =>
  api.get('/dashboard', {
    params: {
      today: todayString(),
      tzOffset: new Date().getTimezoneOffset(),
    },
  });
