import axios from 'axios';

// One shared Axios instance. Every API call in the app uses this.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

export const handleUnauthorized = (url) => {
  const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');
  if (isAuthForm) return;

  localStorage.removeItem('token');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

// Before every request: attach the login token (if we have one)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// After every response: if the token is rejected, send the user to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401) handleUnauthorized(url);
    return Promise.reject(error);
  }
);

export default api;
