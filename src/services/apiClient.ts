import axios, { AxiosError, AxiosHeaders } from 'axios';
import {
  clearAuthToken,
  clearImpersonatedUserId,
  getAuthToken,
  getGuestToken,
  getImpersonatedUserId,
  IMPERSONATION_HEADER,
} from './token';
import { trackServerWakeUp } from './serverWakeUp';
import { apiBaseUrl } from '@/constants';

/**
 * Constants
 */

/**
 * Axios client for application APIs
 */
export const apiClient = axios.create({
  baseURL: `${apiBaseUrl}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

trackServerWakeUp(apiClient);

/**
 * Middleware: Inject the bearer token for secured app endpoints
 */
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  const guestToken = getGuestToken();
  if (!token && !guestToken) return config;

  config.headers = AxiosHeaders.from(config.headers);
  config.headers.set('Authorization', `Bearer ${guestToken ? 'tla_guest_token' : token}`);
  const organizationId = localStorage.getItem('tla_organization_id');
  if (organizationId) config.headers.set('X-Organization-Id', organizationId);
  const impersonatedUserId = guestToken ? null : getImpersonatedUserId();
  if (impersonatedUserId) config.headers.set(IMPERSONATION_HEADER, impersonatedUserId);
  return config;
});

/**
 * Middleware: Clear invalid tokens when the backend answers with 401
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    if (error.response?.status === 401 && getAuthToken()) {
      clearAuthToken();
      clearImpersonatedUserId();
    }
    // A refused impersonation (target deleted, rights revoked) only ends the
    // impersonation: the admin keeps their own session.
    const code = (error.response?.data as { code?: string } | undefined)?.code;
    if (error.response?.status === 403 && code === 'IMPERSONATION_DENIED') clearImpersonatedUserId();
    // Surface the backend's explanation (e.g. "Giocatore non trovato") instead
    // of Axios' generic "Request failed with status code 400".
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) error.message = message;
    return Promise.reject(error);
  }
);
