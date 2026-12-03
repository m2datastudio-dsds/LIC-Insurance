import axios from 'axios';

const environmentUrl = import.meta.env.VITE_API_URL?.trim();
const isLocalUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(?:\/|$)/i.test(environmentUrl || '');

// A localhost URL embedded in a production bundle points at the visitor's
// computer, not this application's backend. Production is served by Express,
// so its API is always available at the same-origin /api path.
const configuredUrl = import.meta.env.PROD && isLocalUrl
  ? '/api'
  : environmentUrl || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

export const API_BASE_URL = configuredUrl.replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
});

export function createAuthenticatedApi(token) {
  return axios.create({
    baseURL: API_BASE_URL,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export default api;
