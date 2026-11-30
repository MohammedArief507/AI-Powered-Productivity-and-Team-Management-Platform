import api from './api.js';

// All calls for the Projects module
export const getProjects = () => api.get('/projects');
export const getProject = (id) => api.get(`/projects/${id}`);
export const createProject = (data) => api.post('/projects', data);
export const updateProject = (id, data) => api.put(`/projects/${id}`, data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);
export const getProjectTasks = (id) => api.get(`/projects/${id}/tasks`);

export const addMember = (id, data) => api.post(`/projects/${id}/members`, data);
export const changeMemberRole = (id, userId, role) =>
  api.patch(`/projects/${id}/members/${userId}`, { role });
export const removeMember = (id, userId) => api.delete(`/projects/${id}/members/${userId}`);
