import api from './api.js';

// All calls for the Team Management module
export const getTeam = (params) => api.get('/team', { params });
export const getTeamMember = (userId) => api.get(`/team/${userId}`);
