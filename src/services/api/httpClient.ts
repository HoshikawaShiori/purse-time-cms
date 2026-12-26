import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { env } from '../../config/env';

export interface NormalizedApiError {
  status: number;
  message: string;
  code?: string;
  details?: unknown;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(payload: NormalizedApiError) {
    super(payload.message);
    this.name = 'ApiRequestError';
    this.status = payload.status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

type TokenResolver = () => string | null | Promise<string | null>;
type RefreshHandler = () => Promise<string | null>;

let authTokenResolver: TokenResolver | null = null;
let refreshHandler: RefreshHandler | null = null;
let refreshInFlight: Promise<string | null> | null = null;

/**
 * Registers a CMS authentication token provider (Bearer JWT for admin endpoints)
 * without coupling presentation or service modules to a specific auth library.
 */
export function setAuthTokenResolver(resolver: TokenResolver | null): void {
  authTokenResolver = resolver;
}

export function setAuthRefreshHandler(handler: RefreshHandler | null): void {
  refreshHandler = handler;
}

export const httpClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  withCredentials: env.apiWithCredentials,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (authTokenResolver && !config.headers.Authorization) {
    const token = await authTokenResolver();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

function extractDrfErrorMessage(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;
  if (typeof obj.detail === 'string' && obj.detail.trim()) return obj.detail;
  if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
  for (const [field, val] of Object.entries(obj)) {
    if (Array.isArray(val) && typeof val[0] === 'string') {
      return `${field}: ${val[0]}`;
    }
    if (typeof val === 'string' && val.trim()) {
      return `${field}: ${val}`;
    }
  }
  return null;
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ detail?: string; message?: string; code?: string; details?: unknown }>) => {
    const originalConfig = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const status = error.response?.status ?? 0;

    // Attempt transparent JWT access-token refresh once on 401
    if (
      status === 401 &&
      refreshHandler &&
      originalConfig &&
      !originalConfig._retried &&
      !(originalConfig.url ?? '').includes('/auth/')
    ) {
      originalConfig._retried = true;
      try {
        if (!refreshInFlight) {
          refreshInFlight = refreshHandler().finally(() => {
            refreshInFlight = null;
          });
        }
        const nextToken = await refreshInFlight;
        if (nextToken) {
          originalConfig.headers.Authorization = `Bearer ${nextToken}`;
          return httpClient.request(originalConfig);
        }
      } catch {
        /* fall through to normalized error */
      }
    }

    const message =
      extractDrfErrorMessage(error.response?.data) ||
      (status === 0
        ? 'Unable to reach the showroom API. Check your network or API configuration.'
        : error.message || 'An unexpected API error occurred.');

    return Promise.reject(
      new ApiRequestError({
        status,
        message,
        code: error.response?.data?.code ?? error.code,
        details: error.response?.data?.details ?? error.response?.data,
      })
    );
  }
);
