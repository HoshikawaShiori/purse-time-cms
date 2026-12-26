import type { CatalogFilterParams, GraphqlQueryPayload, ProductRecord } from '../types/catalog';
import type {
  CustomGraphqlVariable,
  GraphqlVariableValueType,
  ProductDataSourceConfig,
  QueryVariablesConfig,
  SingleProductDataSourceConfig,
} from '../types/cms';

export interface ResolvedGraphqlVarMap {
  enabled: boolean;
  operationName: string;
  maison: string | null;
  silhouette: string | null;
  hardware: string | null;
  sort: string | null;
  search: string | null;
  page: string | null;
  pageSize: string | null;
  limit: string | null;
  featured: string | null;
  ids: string | null;
}

/** Strips leading `$` and enforces valid GraphQL variable identifier characters. */
export function sanitizeGraphqlVarName(raw: string): string {
  const cleaned = raw.trim().replace(/^\$+/, '').replace(/[^_A-Za-z0-9]/g, '');
  if (!cleaned) return '';
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

function resolveVarName(
  primary: string | undefined,
  legacy: string | undefined,
  fallback: string
): string | null {
  if (primary === '') return null;
  if (primary !== undefined) {
    const clean = sanitizeGraphqlVarName(primary);
    return clean || null;
  }
  if (legacy === '') return null;
  if (legacy !== undefined) {
    const clean = sanitizeGraphqlVarName(legacy);
    return clean || null;
  }
  return fallback;
}

export function resolveGraphqlVarMap(
  config?: QueryVariablesConfig,
  defaultEnabled = false
): ResolvedGraphqlVarMap {
  const enabled = config?.enabled ?? defaultEnabled;
  const operationName =
    sanitizeGraphqlVarName(config?.operationName || 'GetProducts') || 'GetProducts';

  if (!enabled) {
    return {
      enabled: false,
      operationName,
      maison: null,
      silhouette: null,
      hardware: null,
      sort: null,
      search: null,
      page: null,
      pageSize: null,
      limit: null,
      featured: null,
      ids: null,
    };
  }

  return {
    enabled: true,
    operationName,
    maison: resolveVarName(config?.maisonVar, config?.maisonParam, 'maison'),
    silhouette: resolveVarName(config?.silhouetteVar, config?.silhouetteParam, 'silhouette'),
    hardware: resolveVarName(config?.hardwareVar, config?.hardwareParam, 'hardware'),
    sort: resolveVarName(config?.sortVar, config?.sortParam, 'sort'),
    search: resolveVarName(config?.searchVar, config?.searchParam, 'search'),
    page: resolveVarName(config?.pageVar, config?.pageParam, 'page'),
    pageSize: resolveVarName(config?.pageSizeVar, undefined, 'pageSize'),
    limit: resolveVarName(config?.limitVar, config?.limitParam, 'limit'),
    featured: resolveVarName(config?.featuredVar, config?.featuredParam, 'featuredOnly'),
    ids: resolveVarName(config?.idsVar, undefined, 'ids'),
  };
}

export function coerceGraphqlValue(raw: string, type: GraphqlVariableValueType): unknown {
  const trimmed = raw.trim();
  if (type === 'number') {
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : undefined;
  }
  if (type === 'boolean') {
    if (!trimmed) return undefined;
    const low = trimmed.toLowerCase();
    if (low === 'true' || low === '1' || low === 'yes') return true;
    if (low === 'false' || low === '0' || low === 'no') return false;
    return undefined;
  }
  if (type === 'string_list') {
    const arr = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return arr.length > 0 ? arr : undefined;
  }
  if (type === 'json') {
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  return trimmed || undefined;
}

function inferGraphqlTypeLabel(val: unknown, declared?: GraphqlVariableValueType): string {
  if (declared === 'number') return Number.isInteger(val) ? 'Int' : 'Float';
  if (declared === 'boolean') return 'Boolean';
  if (declared === 'string_list') return '[String!]';
  if (declared === 'json') return 'JSON';
  if (typeof val === 'boolean') return 'Boolean';
  if (typeof val === 'number') return Number.isInteger(val) ? 'Int' : 'Float';
  if (Array.isArray(val)) return '[String!]';
  if (val && typeof val === 'object') return 'JSON';
  return 'String';
}

export function parseRawGraphqlJson(raw?: string): {
  parsed: Record<string, unknown>;
  error: string | null;
} {
  if (!raw || !raw.trim()) return { parsed: {}, error: null };
  try {
    const val = JSON.parse(raw) as unknown;
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      return { parsed: {}, error: 'GraphQL variables JSON must be a key/value object (e.g. { "minYear": 2020 }).' };
    }
    return { parsed: val as Record<string, unknown>, error: null };
  } catch {
    return { parsed: {}, error: 'Invalid JSON syntax in extra GraphQL variables.' };
  }
}

export interface GraphqlRuntimeContext {
  routeSlug?: string | null;
  searchParams?: URLSearchParams | null;
  page?: number;
  pageSize?: number;
  /** Set false when the caller fetches the full flat list and paginates client-side. */
  includePaginationVars?: boolean;
  filters?: CatalogFilterParams;
}

function resolveCustomVariables(
  customVariables: CustomGraphqlVariable[] | undefined,
  ctx?: GraphqlRuntimeContext
): { values: Record<string, unknown>; types: Record<string, GraphqlVariableValueType> } {
  const values: Record<string, unknown> = {};
  const types: Record<string, GraphqlVariableValueType> = {};
  if (!Array.isArray(customVariables)) return { values, types };

  customVariables.forEach((v) => {
    const name = sanitizeGraphqlVarName(v.name);
    if (!name) return;
    let rawVal = v.value ?? '';
    if (v.source === 'route_slug' && ctx?.routeSlug) {
      rawVal = ctx.routeSlug;
    } else if (v.source === 'url_param' && v.sourceKey && ctx?.searchParams) {
      const fromParam = ctx.searchParams.get(v.sourceKey.trim());
      if (fromParam !== null && fromParam !== '') rawVal = fromParam;
    }
    const coerced = coerceGraphqlValue(rawVal, v.type);
    if (coerced !== undefined) {
      values[name] = coerced;
      types[name] = v.type;
    }
  });

  return { values, types };
}

/**
 * Builds a complete, spec-valid GraphQL `{ operationName, query, variables }` payload
 * for any dynamic product collection element (`CatalogGallery`, `FeaturedCarousel`, `NewArrivalsGrid`, `CustomElement`).
 */
export function buildProductsGraphqlRequest(
  dataSource?: ProductDataSourceConfig,
  ctx?: GraphqlRuntimeContext,
  defaultEnabled = false
): GraphqlQueryPayload | null {
  const qv = dataSource?.queryVariables;
  const map = resolveGraphqlVarMap(qv, defaultEnabled);
  if (!map.enabled) return null;

  const filters = ctx?.filters;
  const variables: Record<string, unknown> = {};
  const declaredTypes: Record<string, GraphqlVariableValueType> = {};

  const maison = filters?.maison ?? dataSource?.maison;
  if (map.maison && maison && maison !== 'all') {
    variables[map.maison] = maison;
    declaredTypes[map.maison] = 'string';
  }
  const silhouette = filters?.silhouette ?? dataSource?.silhouette;
  if (map.silhouette && silhouette && silhouette !== 'all') {
    variables[map.silhouette] = silhouette;
    declaredTypes[map.silhouette] = 'string';
  }
  const hardware = filters?.hardware ?? dataSource?.hardware;
  if (map.hardware && hardware && hardware !== 'all') {
    variables[map.hardware] = hardware;
    declaredTypes[map.hardware] = 'string';
  }
  const sort = filters?.sort ?? dataSource?.sort;
  if (map.sort && sort) {
    variables[map.sort] = sort;
    declaredTypes[map.sort] = 'string';
  }
  const search = filters?.search ?? dataSource?.search;
  if (map.search && search && search.trim()) {
    variables[map.search] = search.trim();
    declaredTypes[map.search] = 'string';
  }
  const featuredOnly = filters?.featuredOnly ?? dataSource?.featuredOnly;
  if (map.featured && typeof featuredOnly === 'boolean') {
    variables[map.featured] = featuredOnly;
    declaredTypes[map.featured] = 'boolean';
  }
  const limit = filters?.limit ?? dataSource?.limit;
  if (map.limit && typeof limit === 'number' && limit > 0) {
    variables[map.limit] = limit;
    declaredTypes[map.limit] = 'number';
  }
  const selectedIds =
    filters?.selectedIds ??
    (dataSource?.selectionMode === 'manual' ? dataSource.selectedIds : undefined);
  if (map.ids && selectedIds && selectedIds.length > 0) {
    variables[map.ids] = selectedIds;
    declaredTypes[map.ids] = 'string_list';
  }
  const includePagination = ctx?.includePaginationVars !== false;
  if (includePagination && map.page && (ctx?.page !== undefined || dataSource?.enablePagination)) {
    variables[map.page] = ctx?.page ?? 1;
    declaredTypes[map.page] = 'number';
  }
  if (
    includePagination &&
    map.pageSize &&
    (ctx?.pageSize !== undefined || dataSource?.enablePagination)
  ) {
    variables[map.pageSize] = ctx?.pageSize ?? dataSource?.pageSize ?? 6;
    declaredTypes[map.pageSize] = 'number';
  }

  // Merge typed custom GraphQL variables
  const custom = resolveCustomVariables(qv?.customVariables, ctx);
  Object.entries(custom.values).forEach(([k, val]) => {
    variables[k] = val;
    declaredTypes[k] = custom.types[k];
  });

  // Merge raw JSON variables if valid
  const rawJson = parseRawGraphqlJson(qv?.rawVariablesJson);
  if (!rawJson.error) {
    Object.entries(rawJson.parsed).forEach(([k, val]) => {
      const clean = sanitizeGraphqlVarName(k);
      if (clean) variables[clean] = val;
    });
  }

  if (qv?.queryDocument && qv.queryDocument.trim()) {
    return {
      operationName: map.operationName,
      query: qv.queryDocument.trim(),
      variables,
    };
  }

  const varKeys = Object.keys(variables);
  const varDecls = varKeys
    .map((k) => `$${k}: ${inferGraphqlTypeLabel(variables[k], declaredTypes[k])}`)
    .join(', ');
  const fieldArgs = varKeys.map((k) => `${k}: $${k}`).join(', ');
  const signature = varDecls ? `(${varDecls})` : '';
  const argsClause = fieldArgs ? `(${fieldArgs})` : '';

  const query = `query ${map.operationName}${signature} {
  products${argsClause} {
    id
    slug
    maison
    maisonKey
    title
    fullName
    origin
    year
    silhouette
    hardwareType
    material
    hardware
    spec
    condition
    featured
    image
    alt
  }
}`;

  return {
    operationName: map.operationName,
    query,
    variables,
  };
}

/**
 * Builds a GraphQL `{ operationName, query, variables }` payload for single-listing elements
 * (e.g. `Single Bag Spotlight` or `Custom Element — Specific Listing`).
 */
export function buildSingleProductGraphqlRequest(
  singleSource?: SingleProductDataSourceConfig,
  resolvedSlug?: string | null,
  ctx?: GraphqlRuntimeContext
): GraphqlQueryPayload {
  const operationName =
    sanitizeGraphqlVarName(singleSource?.graphqlOperationName || 'GetProductBySlug') ||
    'GetProductBySlug';
  const slugVar = sanitizeGraphqlVarName(singleSource?.graphqlSlugVar || 'slug') || 'slug';
  const slugVal =
    (resolvedSlug || singleSource?.productSlug || 'hermes-kelly-25-red-calfskin').trim();

  const variables: Record<string, unknown> = {
    [slugVar]: slugVal,
  };
  const declaredTypes: Record<string, GraphqlVariableValueType> = {
    [slugVar]: 'string',
  };

  const custom = resolveCustomVariables(singleSource?.customVariables, ctx);
  Object.entries(custom.values).forEach(([k, val]) => {
    variables[k] = val;
    declaredTypes[k] = custom.types[k];
  });

  const varKeys = Object.keys(variables);
  const varDecls = varKeys
    .map((k) =>
      k === slugVar
        ? `$${k}: String!`
        : `$${k}: ${inferGraphqlTypeLabel(variables[k], declaredTypes[k])}`
    )
    .join(', ');
  const fieldArgs = varKeys.map((k) => `${k}: $${k}`).join(', ');

  const query = `query ${operationName}(${varDecls}) {
  product(${fieldArgs}) {
    id
    slug
    maison
    title
    fullName
    origin
    year
    material
    hardware
    spec
    condition
    description
    image
    gallery { src thumb alt }
  }
}`;

  return {
    operationName,
    query,
    variables,
  };
}

/**
 * Mock-production GraphQL variable evaluator: applies extra GraphQL variables
 * (such as `$minYear`, `$maxYear`, `$year`, `$brand`, `$origin`, `$material`, `$excludeSlug`)
 * on top of standard catalog filters so Admin previews and static mock builds reflect them live.
 */
export function applyExtraGraphqlVariables(
  items: ProductRecord[],
  variables?: Record<string, unknown>
): ProductRecord[] {
  if (!variables || Object.keys(variables).length === 0) return items;
  let out = items;

  const minYear = Number(variables.minYear ?? variables.yearMin ?? variables.fromYear);
  if (Number.isFinite(minYear) && minYear > 0) {
    out = out.filter((p) => p.year >= minYear);
  }

  const maxYear = Number(variables.maxYear ?? variables.yearMax ?? variables.toYear);
  if (Number.isFinite(maxYear) && maxYear > 0) {
    out = out.filter((p) => p.year <= maxYear);
  }

  const exactYear = Number(variables.year);
  if (Number.isFinite(exactYear) && exactYear > 0) {
    out = out.filter((p) => p.year === exactYear);
  }

  const brand = typeof variables.brand === 'string' ? variables.brand.trim().toLowerCase() : '';
  if (brand && brand !== 'all') {
    out = out.filter(
      (p) =>
        p.maisonKey.toLowerCase() === brand || p.maison.toLowerCase().includes(brand)
    );
  }

  const material =
    typeof variables.material === 'string' ? variables.material.trim().toLowerCase() : '';
  if (material) {
    out = out.filter((p) => p.material.toLowerCase().includes(material));
  }

  const origin = typeof variables.origin === 'string' ? variables.origin.trim().toLowerCase() : '';
  if (origin) {
    out = out.filter((p) => p.origin.toLowerCase().includes(origin));
  }

  const excludeSlug =
    typeof variables.excludeSlug === 'string' ? variables.excludeSlug.trim().toLowerCase() : '';
  if (excludeSlug) {
    out = out.filter((p) => p.slug.toLowerCase() !== excludeSlug);
  }

  return out;
}
