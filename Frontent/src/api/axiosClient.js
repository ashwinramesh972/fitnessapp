// src/api/axiosClient.js
import axios from 'axios';

const BASE_URL = `${import.meta.env.VITE_API_URL}/api`;

const axiosClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach access token ──────────────────────────────

axiosClient.interceptors.request.use(
  (config) => {
    // Lets the backend use the user's local date/time instead of the server's (UTC)
    try {
      config.headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      /* very old browser: backend falls back to India time */
    }

    const token = localStorage.getItem('fitos_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle token expiry with silent refresh ─────────

let _isRefreshing   = false;
let _refreshQueue   = []; // queued requests while refresh is in flight

const _processQueue = (error, token = null) => {
  _refreshQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else       prom.resolve(token);
  });
  _refreshQueue = [];
};

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const isExpired    = error.response?.status === 401;
    const errorType    = error.response?.data?.error_type;
    const isExpiredMsg = errorType === 'token_expired';

    // Only attempt refresh for expired tokens (not invalid/missing)
    if (isExpired && isExpiredMsg && !originalRequest._retry) {
      originalRequest._retry = true;

      if (_isRefreshing) {
        // Queue this request until the refresh completes
        return new Promise((resolve, reject) => {
          _refreshQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      _isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem('fitos_refresh_token');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(
          `${BASE_URL}/auth/refresh`,
          {},
          { headers: { Authorization: `Bearer ${refreshToken}` } }
        );

        const newAccessToken = data.access_token || data.token;
        localStorage.setItem('fitos_token', newAccessToken);

        axiosClient.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization             = `Bearer ${newAccessToken}`;

        _processQueue(null, newAccessToken);

        return axiosClient(originalRequest);
      } catch (refreshError) {
        _processQueue(refreshError, null);
        // Refresh failed — force logout
        localStorage.removeItem('fitos_token');
        localStorage.removeItem('fitos_refresh_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        _isRefreshing = false;
      }
    }

    // Non-expired 401 (missing/invalid token) — hard redirect
    if (isExpired && !isExpiredMsg && !originalRequest._retry) {
      localStorage.removeItem('fitos_token');
      localStorage.removeItem('fitos_refresh_token');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default axiosClient;