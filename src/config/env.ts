const DEFAULT_API_BASE_URL = 'http://localhost:8080/api';
const API_URL_STORAGE_KEY = 'aegis_api_base_url_override';

export const envConfig = {
  defaultApiBaseUrl:
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      import.meta.env.VITE_API_BASE_URL) ||
    DEFAULT_API_BASE_URL,
  requestTimeoutMs: 15000,
};

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const override = window.sessionStorage.getItem(API_URL_STORAGE_KEY);
    if (override && override.trim().length > 0) {
      return override.trim().replace(/\/+$/, '');
    }
  }
  return envConfig.defaultApiBaseUrl.replace(/\/+$/, '');
}

export function setApiBaseUrlOverride(url: string | null): void {
  if (typeof window === 'undefined') return;
  if (!url || url.trim() === '' || url.trim() === envConfig.defaultApiBaseUrl) {
    window.sessionStorage.removeItem(API_URL_STORAGE_KEY);
  } else {
    window.sessionStorage.setItem(API_URL_STORAGE_KEY, url.trim().replace(/\/+$/, ''));
  }
}
