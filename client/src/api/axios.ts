import axios from 'axios';
import showToast from '../lib/toast';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Track which error messages have been auto-toasted recently to avoid duplicates
let lastGlobalToastMsg = '';
let lastGlobalToastTime = 0;

const fireGlobalErrorOnce = (msg: string) => {
  const now = Date.now();
  if (msg === lastGlobalToastMsg && now - lastGlobalToastTime < 4000) return;
  lastGlobalToastMsg = msg;
  lastGlobalToastTime = now;
  showToast.error(msg);
};

// Global response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Pages that handle errors themselves set this flag to skip global toasting
    if (error.config?.skipGlobalErrorToast) {
      return Promise.reject(error);
    }

    const status = error.response?.status;

    if (!error.response) {
      // Network error / server unreachable
      fireGlobalErrorOnce('Connection lost. Check your network and try again.');
      return Promise.reject(error);
    }

    if (status === 401) {
      const requestUrl: string = error.config?.url ?? '';

      // Auth endpoints (login/signup) return 401 for wrong credentials — that is
      // NOT a session expiry. Let the calling page handle it, don't redirect.
      if (requestUrl.includes('/auth/')) {
        return Promise.reject(error);
      }

      // For all other 401s: the token has expired or is invalid → kick to login
      localStorage.removeItem('token');
      showToast.error('Session expired. Please sign in again.');
      setTimeout(() => { window.location.href = '/login'; }, 800);
      return Promise.reject(error);
    }

    if (status === 403) {
      fireGlobalErrorOnce("You don't have permission to perform this action.");
      return Promise.reject(error);
    }

    if (status === 500) {
      fireGlobalErrorOnce('Server error. Please try again in a moment.');
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export default api;
