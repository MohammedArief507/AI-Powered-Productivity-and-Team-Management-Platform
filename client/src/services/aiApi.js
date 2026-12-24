import api from './api.js';
import { todayString } from '../utils/dates.js';

// All calls for the AI Assistant. The Gemini key never reaches the browser:
// the browser only talks to our own server.
export const getAIStatus = () => api.get('/ai/status');
export const getAIConversation = () => api.get('/ai/conversation');
export const clearAIConversation = () => api.delete('/ai/conversation');

// The date and time zone let the assistant understand "today" and "tomorrow".
export const sendAIMessage = (message, { signal } = {}) =>
  api.post(
    '/ai/chat',
    { message, today: todayString(), tzOffset: new Date().getTimezoneOffset() },
    { signal }
  );

export const confirmAIAction = (actionId) => api.post(`/ai/actions/${actionId}/confirm`);
export const cancelAIAction = (actionId) => api.post(`/ai/actions/${actionId}/cancel`);
