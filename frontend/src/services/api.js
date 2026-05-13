// ─── Axios instance ───────────────────────────────────────────────────────────
// Centralised HTTP client used by every React Query call in the app.
// Base URL points to /api which Vite proxies to http://localhost:5000
// (see vite.config.js proxy section).
// ─────────────────────────────────────────────────────────────────────────────
import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// ─── Request interceptor ──────────────────────────────────────────────────────
// Automatically attaches the JWT from localStorage to every request so
// individual callers don't have to manage the Authorization header manually.
// Zustand persists the store under the key "auth" → state.token
api.interceptors.request.use((config) => {
  const auth = JSON.parse(localStorage.getItem('auth') || '{}');
  const token = auth?.state?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor ─────────────────────────────────────────────────────
// If the server returns 401 (expired / invalid token), clear the stored
// auth data and redirect the user to the login page automatically.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('auth');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
