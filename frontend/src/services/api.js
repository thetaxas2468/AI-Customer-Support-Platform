// ─── Axios instance ───────────────────────────────────────────────────────────
// Centralised HTTP client used by every React Query call in the app.
// Base URL points to /api which Vite proxies to http://localhost:5000
// (see vite.config.js proxy section).
//
// Every request and response is automatically logged to backend/logs/frontend.log
// via the logger utility.
// ─────────────────────────────────────────────────────────────────────────────
import axios from 'axios';
import logger from '../utils/logger';

const api = axios.create({ baseURL: '/api' });

// ─── Request interceptor ──────────────────────────────────────────────────────
// 1. Attaches the JWT from localStorage to every request
// 2. Logs the outgoing call
api.interceptors.request.use((config) => {
  const auth = JSON.parse(localStorage.getItem('auth') || '{}');
  const token = auth?.state?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;

  logger.info(`→ ${config.method?.toUpperCase()} ${config.url}`);
  return config;
});

// ─── Response interceptor ─────────────────────────────────────────────────────
// Success path: log status + url
// Error path:   log the error details, redirect on 401
api.interceptors.response.use(
  (res) => {
    logger.success(`← ${res.config.method?.toUpperCase()} ${res.config.url} ${res.status}`, {
      status: res.status,
    });
    return res;
  },
  (err) => {
    const status = err.response?.status;
    const url    = err.config?.url;

    logger.error(`← ${err.config?.method?.toUpperCase()} ${url} ${status ?? 'NO_RESPONSE'}`, {
      status,
      message: err.response?.data?.message || err.message,
    });

    if (status === 401) {
      localStorage.removeItem('auth');
      window.location.href = '/login';
    }

    return Promise.reject(err);
  }
);

export default api;
