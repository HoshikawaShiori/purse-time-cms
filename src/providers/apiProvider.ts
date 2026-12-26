import { env } from '../config/env';
import { httpClient, ApiRequestError } from '../services/api/httpClient';
import { readMockOverlay } from '../shared/mockStore';
import type { CatalogFilterParams, ProductRecord } from '../types/catalog';
import type {
  ElementPreset,
  ElementTypeDefinition,
  GlobalElementRecord,
  PageElementInstance,
  PageRecord,
  PageRevision,
  ResolvedPage,
} from '../types/cms';
import type { InquiryPayload, InquiryResult, NavigationConfig, SiteSettings } from '../types/site';
import { applyProductQuery, normalizeSlug } from '../utils/catalogQuery';
import { isDynamicSlugPattern, matchDynamicPageSlug } from '../utils/dynamicRouteMatch';
import { applyExtraGraphqlVariables } from '../utils/graphqlVariables';
import type { DataProvider, MediaAsset } from './types';

const isBrowser = typeof window !== 'undefined';
const pageCache = new Map<string, ResolvedPage | null>();
const pageInFlight = new Map<string, Promise<ResolvedPage | null>>();
let productsRawCache: ProductRecord[] | null = null;
let productsRawInFlight: Promise<ProductRecord[]> | null = null;
let globalElementsCache: GlobalElementRecord[] | null = null;

export function invalidateApiCache(): void {
  pageCache.clear();
  pageInFlight.clear();
  productsRawCache = null;
  productsRawInFlight = null;
  globalElementsCache = null;
}

export function peekCachedPageBySlug(slug: string): ResolvedPage | null | undefined {
  if (!isBrowser) return undefined;
  const normalized = normalizeSlug(slug);
  if (env.apiStaticJson) {
    const overlay = readMockOverlay();
    const overridden = overlay.resolvedPages?.[normalized];
    if (overridden) {
      return overridden.page.status === 'published' ? overridden : null;
    }
    if (overlay.resolvedPages) {
      for (const [pattern, resolved] of Object.entries(overlay.resolvedPages)) {
        if (resolved.page.status !== 'published' || !isDynamicSlugPattern(pattern)) continue;
        const matched = matchDynamicPageSlug(pattern, normalized);
        if (matched) {
          return {
            ...resolved,
            matchedParams: matched.params,
            matchedSlugValue: matched.slugValue,
          };
        }
      }
    }
  }
  return pageCache.get(normalized);
}

function endpoint(path: string): string {
  return env.apiStaticJson ? `${path}.json` : path;
}

async function fetchAllProductsStatic(): Promise<ProductRecord[]> {
  if (isBrowser) {
    const overlay = readMockOverlay();
    if (overlay.products) return overlay.products;
    if (productsRawCache) return productsRawCache;
    if (productsRawInFlight) return productsRawInFlight;
  }
  const req = httpClient
    .get<ProductRecord[]>('/products.json')
    .then(({ data }) => {
      if (isBrowser) productsRawCache = data;
      return data;
    })
    .finally(() => {
      productsRawInFlight = null;
    });
  if (isBrowser) productsRawInFlight = req;
  return req;
}

const REQUIRED_GLOBAL_SLOTS = ['header', 'menu', 'footer', 'modal'] as const;

export async function fetchGlobalElements(): Promise<GlobalElementRecord[]> {
  const path = env.apiStaticJson ? '/admin/global-elements.json' : '/global-elements';
  if (isBrowser && env.apiStaticJson) {
    const overlay = readMockOverlay();
    if (overlay.globalElements) {
      const missingSlots = REQUIRED_GLOBAL_SLOTS.filter(
        (slot) => !overlay.globalElements!.some((item) => item.slot === slot)
      );
      if (missingSlots.length === 0) {
        return overlay.globalElements;
      }
      try {
        const { data } = await httpClient.get<GlobalElementRecord[]>(path);
        const toAdd = data.filter((item) =>
          missingSlots.includes(item.slot as (typeof REQUIRED_GLOBAL_SLOTS)[number])
        );
        return [...overlay.globalElements, ...toAdd];
      } catch {
        return overlay.globalElements;
      }
    }
  }
  if (isBrowser && globalElementsCache) return globalElementsCache;
  try {
    const { data } = await httpClient.get<GlobalElementRecord[]>(path);
    if (isBrowser) globalElementsCache = data;
    return data;
  } catch {
    return [];
  }
}

/**
 * Single production-ready Axios provider.
 * - With `VITE_API_STATIC_JSON=true` (temporary mock production): fetches static JSON
 *   responses from `VITE_API_BASE_URL` (e.g. `/mock-api/*.json`) via Axios.
 * - With `VITE_API_STATIC_JSON=false` (live backend): calls standard REST endpoints directly.
 */
export const apiProvider: DataProvider = {
  async listPublishedPages() {
    if (isBrowser && env.apiStaticJson) {
      const overlay = readMockOverlay();
      if (overlay.pages) return overlay.pages.filter((p) => p.status === 'published');
    }
    const { data } = await httpClient.get<PageRecord[]>(endpoint('/pages'), {
      params: env.apiStaticJson ? undefined : { status: 'published' },
    });
    return data.filter((p) => p.status === 'published');
  },

  async getPublishedPageBySlug(slug: string) {
    const normalized = normalizeSlug(slug);
    if (isBrowser && env.apiStaticJson) {
      const overlay = readMockOverlay();
      const overridden = overlay.resolvedPages?.[normalized];
      if (overridden) {
        return overridden.page.status === 'published' ? overridden : null;
      }
      if (overlay.resolvedPages) {
        for (const [pattern, resolved] of Object.entries(overlay.resolvedPages)) {
          if (resolved.page.status !== 'published' || !isDynamicSlugPattern(pattern)) continue;
          const matched = matchDynamicPageSlug(pattern, normalized);
          if (matched) {
            return {
              ...resolved,
              matchedParams: matched.params,
              matchedSlugValue: matched.slugValue,
            };
          }
        }
      }
    }
    if (isBrowser && pageCache.has(normalized)) {
      return pageCache.get(normalized) ?? null;
    }
    if (isBrowser && pageInFlight.has(normalized)) {
      return pageInFlight.get(normalized)!;
    }

    const slugSegment =
      normalized === '/'
        ? 'home'
        : normalized
            .replace(/^\//, '')
            .split('/')
            .map((part) => encodeURIComponent(part))
            .join('/');
    const req = (async (): Promise<ResolvedPage | null> => {
      try {
        const { data } = await httpClient.get<ResolvedPage>(endpoint(`/pages/${slugSegment}`), {
          params: env.apiStaticJson ? undefined : { status: 'published' },
        });
        const result = !data || data.page?.status !== 'published' ? null : data;
        if (isBrowser) pageCache.set(normalized, result);
        return result;
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 404) {
          // Fallback: match published dynamic `:slug` pages (e.g. `/testpage/:slug`)
          try {
            const publishedPages = await apiProvider.listPublishedPages();
            for (const candidate of publishedPages) {
              if (!isDynamicSlugPattern(candidate.slug)) continue;
              const matched = matchDynamicPageSlug(candidate.slug, normalized);
              if (!matched) continue;
              const base = await apiProvider.getPublishedPageBySlug(candidate.slug);
              if (base) {
                const dynResult: ResolvedPage = {
                  ...base,
                  matchedParams: matched.params,
                  matchedSlugValue: matched.slugValue,
                };
                if (isBrowser) pageCache.set(normalized, dynResult);
                return dynResult;
              }
            }
          } catch {
            /* ignore fallback lookup failure */
          }
          if (isBrowser) pageCache.set(normalized, null);
          return null;
        }
        throw err;
      } finally {
        pageInFlight.delete(normalized);
      }
    })();

    if (isBrowser) pageInFlight.set(normalized, req);
    return req;
  },

  async getPageRevisions(pageId: string) {
    if (env.apiStaticJson) {
      const { data } = await httpClient.get<PageRevision[]>('/revisions.json');
      return data.filter((r) => r.pageId === pageId);
    }
    const { data } = await httpClient.get<PageRevision[]>(
      `/pages/${encodeURIComponent(pageId)}/revisions`
    );
    return data;
  },

  async listElementTypes() {
    const { data } = await httpClient.get<ElementTypeDefinition[]>(endpoint('/elements'));
    return data.filter((t) => t.isActive);
  },

  async getElementTypeById(id: string) {
    if (env.apiStaticJson) {
      const all = await this.listElementTypes();
      return all.find((t) => t.id === id) ?? null;
    }
    try {
      const { data } = await httpClient.get<ElementTypeDefinition>(
        `/elements/${encodeURIComponent(id)}`
      );
      return data;
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) return null;
      throw err;
    }
  },

  async listElementPresets(elementTypeId?: string) {
    if (env.apiStaticJson) {
      const { data } = await httpClient.get<ElementPreset[]>('/element-presets.json');
      return elementTypeId ? data.filter((p) => p.elementTypeId === elementTypeId) : data;
    }
    const { data } = await httpClient.get<ElementPreset[]>('/element-presets', {
      params: elementTypeId ? { element_type_id: elementTypeId } : undefined,
    });
    return data;
  },

  async listPageElements(pageId: string) {
    if (env.apiStaticJson) {
      const pages = await this.listPublishedPages();
      const target = pages.find((p) => p.id === pageId);
      if (!target) return [];
      const resolved = await this.getPublishedPageBySlug(target.slug);
      return resolved?.elements ?? [];
    }
    const { data } = await httpClient.get<PageElementInstance[]>(
      `/pages/${encodeURIComponent(pageId)}/elements`
    );
    return data;
  },

  async listProducts(filters?: CatalogFilterParams) {
    if (env.apiStaticJson) {
      const data = await fetchAllProductsStatic();
      const baseFiltered = applyProductQuery(data, filters);
      return applyExtraGraphqlVariables(baseFiltered, filters?.graphql?.variables);
    }
    if (env.graphqlEndpoint && filters?.graphql) {
      const { data } = await httpClient.post<{
        data?: { products?: ProductRecord[] };
        errors?: Array<{ message: string }>;
      }>(env.graphqlEndpoint, filters.graphql);
      if (data?.errors?.length) {
        throw new Error(data.errors[0].message);
      }
      return data?.data?.products ?? [];
    }
    const { graphql: _ignored, ...restParams } = filters ?? {};
    const { data } = await httpClient.get<ProductRecord[]>('/products', { params: restParams });
    return data;
  },

  async getProductById(id: string) {
    if (env.apiStaticJson) {
      const data = await fetchAllProductsStatic();
      const normalized = id.trim().toLowerCase();
      return data.find((p) => p.id.toLowerCase() === normalized) ?? null;
    }
    try {
      const { data } = await httpClient.get<ProductRecord>(`/products/${encodeURIComponent(id)}`);
      return data;
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) return null;
      throw err;
    }
  },

  async getProductBySlug(slug: string) {
    const normalized = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    if (env.apiStaticJson) {
      const data = await fetchAllProductsStatic();
      return (
        data.find((p) => p.slug.toLowerCase() === normalized) ??
        data.find((p) => p.id.toLowerCase() === normalized) ??
        null
      );
    }
    try {
      const { data } = await httpClient.get<ProductRecord>(
        `/products/slug/${encodeURIComponent(normalized)}`
      );
      return data;
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) return null;
      throw err;
    }
  },

  async getNavigation() {
    if (isBrowser && env.apiStaticJson) {
      const overlay = readMockOverlay();
      if (overlay.navigation) return overlay.navigation;
    }
    const { data } = await httpClient.get<NavigationConfig>(endpoint('/navigation'));
    return data;
  },

  async getSiteSettings() {
    if (isBrowser && env.apiStaticJson) {
      const overlay = readMockOverlay();
      if (overlay.siteSettings) return overlay.siteSettings;
    }
    const { data } = await httpClient.get<SiteSettings>(endpoint('/site-settings'));
    return data;
  },

  async listMedia() {
    const { data } = await httpClient.get<MediaAsset[]>(endpoint('/media'));
    return data;
  },

  async submitInquiry(payload: InquiryPayload): Promise<InquiryResult> {
    if (env.apiStaticJson) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return {
        status: 'sent',
        referenceId: payload.pieceId
          ? `INQ-${payload.pieceId}-${Date.now().toString(36).slice(-4).toUpperCase()}`
          : `INQ-GEN-${Date.now().toString(36).slice(-4).toUpperCase()}`,
        receivedAt: new Date().toISOString(),
      };
    }
    const { data } = await httpClient.post<InquiryResult>('/inquiries', payload);
    return data;
  },
};
