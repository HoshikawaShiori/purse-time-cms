import { apiProvider } from './apiProvider';
import type { DataProvider } from './types';

let activeProvider: DataProvider = apiProvider;

export function getDataProvider(): DataProvider {
  return activeProvider;
}

/** Allows SSR prerendering or tests to supply a custom provider cleanly. */
export function setDataProvider(provider: DataProvider): void {
  activeProvider = provider;
}
