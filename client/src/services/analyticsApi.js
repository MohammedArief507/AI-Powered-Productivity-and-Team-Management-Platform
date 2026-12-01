import api from './api.js';
import { todayString } from '../utils/dates.js';

// The browser sends its own date and time zone so the weekly numbers
// and "finished on time" match what the user sees on their clock.
export const getAnalytics = () =>
  api.get('/analytics', {
    params: {
      today: todayString(),
      tzOffset: new Date().getTimezoneOffset(),
    },
  });
