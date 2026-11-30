import { ref } from 'vue';
import { isAxiosError, type AxiosInstance } from 'axios';
import { apiBaseUrl } from '@/constants';

/**
 * Detects the API server waking up from Fly's auto-stop.
 *
 * The production API stops its machine after a few idle minutes and the first
 * request then waits ~20 seconds for it to boot. A request still pending after
 * SLOW_REQUEST_MS, when the server has not answered recently, is reported as a
 * wake-up so the UI can explain the wait instead of looking frozen.
 */

/**
 * Constants
 */
const SLOW_REQUEST_MS = 3_000;
// Within this window the server has answered recently, so slowness is not a cold start.
const RECENTLY_AWAKE_MS = 2 * 60_000;

/**
 * State
 */
/** Timestamp at which the wait started, or null when the server is not waking up. */
export const serverWakingSince = ref<number | null>(null);

let pendingRequests = 0;
let lastResponseAt = 0;
let slowTimer: ReturnType<typeof setTimeout> | undefined;

function clearSlowTimer(): void {
  clearTimeout(slowTimer);
  slowTimer = undefined;
}

/**
 * Tracks one request to the API. Call the returned function once the request
 * settles, passing whether the server answered (any HTTP status counts).
 * Silent requests feed the tracker without ever raising the notice.
 */
export function trackServerRequest(options: { silent?: boolean } = {}): (responded: boolean) => void {
  let settled = false;
  if (!options.silent) {
    pendingRequests += 1;
    const recentlyAwake = Date.now() - lastResponseAt < RECENTLY_AWAKE_MS;
    if (!slowTimer && serverWakingSince.value === null && !recentlyAwake) {
      const startedAt = Date.now();
      slowTimer = setTimeout(() => {
        slowTimer = undefined;
        if (pendingRequests > 0) serverWakingSince.value = startedAt;
      }, SLOW_REQUEST_MS);
    }
  }

  return (responded) => {
    if (settled) return;
    settled = true;
    if (!options.silent) pendingRequests = Math.max(0, pendingRequests - 1);
    if (responded) {
      // Any answer proves the machine is up: every waiting request follows shortly.
      lastResponseAt = Date.now();
      clearSlowTimer();
      serverWakingSince.value = null;
    } else if (pendingRequests === 0) {
      clearSlowTimer();
      serverWakingSince.value = null;
    }
  };
}

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    /** Settles the request in the server wake-up tracker. */
    settleServerRequest?: (responded: boolean) => void;
  }
}

/**
 * Feeds every request of an Axios client to the wake-up tracker.
 */
export function trackServerWakeUp(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    config.settleServerRequest = trackServerRequest();
    return config;
  });
  client.interceptors.response.use(
    (response) => {
      response.config.settleServerRequest?.(true);
      return response;
    },
    (error: unknown) => {
      if (isAxiosError(error)) error.config?.settleServerRequest?.(Boolean(error.response));
      return Promise.reject(error);
    },
  );
}

/**
 * Pings the API at startup so the machine boots while the user is still
 * reading the first page or typing credentials. Skipped with MSW mocks.
 */
export function warmUpServer(): void {
  if (!apiBaseUrl) return;
  const done = trackServerRequest({ silent: true });
  fetch(`${apiBaseUrl}/api/health`, { cache: 'no-store' })
    .then(() => done(true))
    .catch(() => done(false));
}
