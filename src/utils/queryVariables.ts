import type { CatalogSortKey } from '../types/catalog';
import type { ProductDataSourceConfig, QueryVariablesConfig } from '../types/cms';

export interface ResolvedQueryVariableNames {
  enabled: boolean;
  syncToUrl: boolean;
  maison: string | null;
  silhouette: string | null;
  hardware: string | null;
  sort: string | null;
  search: string | null;
  page: string | null;
  limit: string | null;
  featured: string | null;
  item: string | null;
}

const VALID_SORTS = new Set<CatalogSortKey>([
  'curated',
  'year-desc',
  'year-asc',
  'maison-asc',
  'title-asc',
]);

function withPrefix(prefix: string, raw: string | undefined, fallback: string): string | null {
  /* Explicit empty string disables that specific variable; undefined uses default */
  if (raw === '') return null;
  const base = (raw ?? fallback).trim();
  if (!base) return null;
  return `${prefix}${base}`;
}

export function isAdminPreviewPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return lower.startsWith('/admin') || lower.startsWith('/app');
}

export function resolveQueryVariableNames(
  config?: QueryVariablesConfig,
  defaultEnabled = false
): ResolvedQueryVariableNames {
  const enabled = config?.enabled ?? defaultEnabled;
  const syncToUrl = config?.syncToUrl ?? defaultEnabled;
  const prefix = (config?.prefix ?? '').trim();

  if (!enabled) {
    return {
      enabled: false,
      syncToUrl: false,
      maison: null,
      silhouette: null,
      hardware: null,
      sort: null,
      search: null,
      page: null,
      limit: null,
      featured: null,
      item: null,
    };
  }

  return {
    enabled: true,
    syncToUrl,
    maison: withPrefix(prefix, config?.maisonVar ?? config?.maisonParam, 'maison'),
    silhouette: withPrefix(prefix, config?.silhouetteVar ?? config?.silhouetteParam, 'silhouette'),
    hardware: withPrefix(prefix, config?.hardwareVar ?? config?.hardwareParam, 'hardware'),
    sort: withPrefix(prefix, config?.sortVar ?? config?.sortParam, 'sort'),
    search: withPrefix(prefix, config?.searchVar ?? config?.searchParam, 'q'),
    page: withPrefix(prefix, config?.pageVar ?? config?.pageParam, 'page'),
    limit: withPrefix(prefix, config?.limitVar ?? config?.limitParam, 'limit'),
    featured: withPrefix(prefix, config?.featuredVar ?? config?.featuredParam, 'priority'),
    item: withPrefix(prefix, config?.slugVar ?? config?.itemParam, 'piece'),
  };
}

export interface ParsedUrlProductQuery {
  maison?: string;
  silhouette?: string;
  hardware?: string;
  sort?: CatalogSortKey;
  search?: string;
  page?: number;
  limit?: number;
  featuredOnly?: boolean;
  item?: string;
}

/**
 * Extracts active product query overrides from `URLSearchParams` according to
 * an element's `QueryVariablesConfig` settings.
 */
export function readQueryVariablesFromUrl(
  searchParams: URLSearchParams,
  names: ResolvedQueryVariableNames
): ParsedUrlProductQuery {
  if (!names.enabled) return {};

  const out: ParsedUrlProductQuery = {};

  if (names.maison) {
    const val = (searchParams.get(names.maison) || '').trim().toLowerCase();
    if (val) out.maison = val;
  }
  if (names.silhouette) {
    const val = (searchParams.get(names.silhouette) || '').trim().toLowerCase();
    if (val) out.silhouette = val;
  }
  if (names.hardware) {
    const val = (searchParams.get(names.hardware) || '').trim().toLowerCase();
    if (val) out.hardware = val;
  }
  if (names.sort) {
    const val = (searchParams.get(names.sort) || '').trim().toLowerCase() as CatalogSortKey;
    if (VALID_SORTS.has(val)) out.sort = val;
  }
  if (names.search) {
    const val = (searchParams.get(names.search) || '').trim();
    if (val) out.search = val;
  }
  if (names.page) {
    const raw = Number(searchParams.get(names.page));
    if (Number.isInteger(raw) && raw >= 1) out.page = raw;
  }
  if (names.limit) {
    const raw = Number(searchParams.get(names.limit));
    if (Number.isInteger(raw) && raw >= 1 && raw <= 100) out.limit = raw;
  }
  if (names.featured) {
    const raw = (searchParams.get(names.featured) || '').trim().toLowerCase();
    if (raw === 'true' || raw === '1') out.featuredOnly = true;
    else if (raw === 'false' || raw === '0') out.featuredOnly = false;
  }
  if (names.item) {
    const val = (searchParams.get(names.item) || '').trim().toLowerCase();
    if (val) out.item = val;
  }

  return out;
}

export function buildExampleQueryString(dataSource?: ProductDataSourceConfig): string {
  const names = resolveQueryVariableNames(dataSource?.queryVariables, false);
  if (!names.enabled) return '';
  const parts: string[] = [];
  if (names.maison) parts.push(`${names.maison}=hermes`);
  if (names.sort) parts.push(`${names.sort}=year-desc`);
  if (names.page) parts.push(`${names.page}=2`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}
