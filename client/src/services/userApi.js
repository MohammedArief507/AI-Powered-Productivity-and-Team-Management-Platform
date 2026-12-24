import api from './api.js';

// All calls for the Settings module. They always act on the logged-in user.
export const updateProfile = (data) => api.put('/users/me/profile', data);
export const updatePreferences = (data) => api.put('/users/me/preferences', data);
export const changePassword = (data) => api.put('/users/me/password', data);
