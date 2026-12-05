import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { envConfig, getApiBaseUrl } from '../config/env';
import { NormalizedApiError } from '../types';

const ACCESS_TOKEN_KEY = 'aegis_access_token';
const REFRESH_TOKEN_KEY = 'aegis_refresh_token';

export const tokenStorage = {
  getAccessToken(): string | null {
    return typeof window !== 'undefined'
      ? window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
      : null;
  },
  setTokens(accessToken: string, refreshToken?: string): void {
    if (typeof window === 'undefined') return;
    window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      window.sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },
  getRefreshToken(): string | null {
    return typeof window !== 'undefined'
      ? window.sessionStorage.getItem(REFRESH_TOKEN_KEY)
      : null;
  },
  clear(): void {
    if (typeof window === 'undefined') return;
    window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export const axiosClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: envConfig.requestTimeoutMs,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Always sync baseURL in case user updated API endpoint in Settings
    config.baseURL = getApiBaseUrl();
    const token = tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function flushQueue(error: unknown, token: string | null = null): void {
  pendingQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  pendingQueue = [];
}

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken) {
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('aegis:auth-expired'));
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (newToken: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              resolve(axiosClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post<{ accessToken: string; refreshToken?: string }>(
          `${getApiBaseUrl()}/auth/refresh`,
          { refreshToken }
        );
        const { accessToken, refreshToken: nextRefresh } = res.data;
        tokenStorage.setTokens(accessToken, nextRefresh);
        flushQueue(null, accessToken);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return axiosClient(originalRequest);
      } catch (refreshError) {
        flushQueue(refreshError, null);
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('aegis:auth-expired'));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

interface SpringErrorPayload {
  message?: string;
  detail?: string;
  error?: string;
  title?: string;
  code?: string;
  timestamp?: string;
  fieldErrors?: Record<string, string>;
  errors?: Array<{ field?: string; defaultMessage?: string; message?: string }>;
}

export function normalizeApiError(err: unknown): NormalizedApiError {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<SpringErrorPayload>;
    if (!axiosErr.response) {
      return {
        status: 0,
        isNetworkError: true,
        message: `Unable to reach the clinic API server at ${getApiBaseUrl()}. Verify that your Spring Boot backend is running and CORS is configured.`,
      };
    }

    const { status, data } = axiosErr.response;
    const fieldErrors: Record<string, string> = { ...(data?.fieldErrors ?? {}) };

    if (Array.isArray(data?.errors)) {
      data.errors.forEach((item) => {
        if (item.field) {
          fieldErrors[item.field] = item.defaultMessage || item.message || 'Invalid value';
        }
      });
    }

    const message =
      data?.message ||
      data?.detail ||
      data?.error ||
      data?.title ||
      (status === 401
        ? 'Your session has expired or credentials are invalid.'
        : status === 403
          ? 'You do not have permission to perform this action.'
          : status === 404
            ? 'The requested record could not be found.'
            : status === 409
              ? 'This time slot or record conflicts with an existing entry.'
              : `Server returned status ${status}.`);

    return {
      status,
      message,
      code: data?.code,
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      isNetworkError: false,
      timestamp: data?.timestamp,
    };
  }

  if (err instanceof Error) {
    return {
      status: 0,
      isNetworkError: false,
      message: err.message,
    };
  }

  return {
    status: 0,
    isNetworkError: false,
    message: 'An unexpected error occurred.',
  };
}
