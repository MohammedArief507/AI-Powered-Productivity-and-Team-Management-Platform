import api from './api.js';

// All calls for the Messages module. Messages are sent with these normal
// requests; Socket.IO only brings new messages in live.
export const getConversations = () => api.get('/messages/conversations');

export const getDirectMessages = (userId, params) => api.get(`/messages/direct/${userId}`, { params });
export const sendDirectMessage = (userId, text) => api.post(`/messages/direct/${userId}`, { text });

export const getProjectMessages = (projectId, params) => api.get(`/messages/project/${projectId}`, { params });
export const sendProjectMessage = (projectId, text) => api.post(`/messages/project/${projectId}`, { text });
