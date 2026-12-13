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
let authTokenResolver: TokenResolver | null = null;

/**
 * Registers a future CMS authentication token provider (e.g. bearer JWT for admin endpoints)
 * without coupling presentation or service modules to a specific auth library.
 */
export function setAuthTokenResolver(resolver: TokenResolver | null): void {
  authTokenResolver = resolver;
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
  if (authTokenResolver) {
    const token = await authTokenResolver();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; code?: string; details?: unknown }>) => {
    const status = error.response?.status ?? 0;
    const message =
      error.response?.data?.message ||
      (status === 0
        ? 'Unable to reach the showroom API. Check your network or API configuration.'
        : error.message || 'An unexpected API error occurred.');

    return Promise.reject(
      new ApiRequestError({
        status,
        message,
        code: error.response?.data?.code ?? error.code,
        details: error.response?.data?.details,
      })
    );
  }
);
