import axios from 'axios';
import { getBrowserStore } from '@/store/authStore';

/**
 * Browser API client. Requests go to the same-origin proxy (/api -> NestJS),
 * so the auth cookie is first-party.
 */
export const api = axios.create({
  baseURL: '/api',
  // No default Content-Type: axios sets application/json for plain objects and
  // multipart/form-data (with boundary) for FormData. A forced JSON default
  // makes axios serialize FormData uploads to JSON, so the file never arrives.
  withCredentials: true,
});

// Session expired while browsing: clear auth state and send to sign-in.
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const requestUrl: string = error.config?.url || '';
      const path = window.location.pathname;
      const ignore =
        ['/auth/login', '/auth/register', '/auth/me'].some(u => requestUrl.includes(u)) ||
        path === '/login' ||
        path === '/register';
      if (!ignore) {
        getBrowserStore()?.getState().setUser(null);
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export default api;
