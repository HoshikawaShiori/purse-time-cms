import { env } from '../config/env';
import { ApiRequestError, httpClient } from '../services/api/httpClient';
import type { CatalogFilterParams, ProductRecord } from '../types/catalog';
import type {
  ElementPreset,
  ElementTypeDefinition,
  PageElementInstance,
  PageRecord,
  PageRevision,
  ResolvedPage,
} from '../types/cms';
import type { InquiryPayload, InquiryResult, NavigationConfig, SiteSettings } from '../types/site';
import { applyProductQuery, normalizeSlug } from '../utils/catalogQuery';
import type { DataProvider, MediaAsset } from './types';

const isBrowser = typeof window !== 'undefined';
const pageCache = new Map<string, ResolvedPage | null>();
const pageInFlight = new Map<string, Promise<ResolvedPage | null>>();
let productsRawCache: ProductRecord[] | null = null;
let productsRawInFlight: Promise<ProductRecord[]> | null = null;

export function peekCachedPageBySlug(slug: string): ResolvedPage | null | undefined {
  if (!isBrowser) return undefined;
  return pageCache.get(normalizeSlug(slug));
}

function endpoint(path: string): string {
  return env.apiStaticJson ? `${path}.json` : path;
}

async function fetchAllProductsStatic(): Promise<ProductRecord[]> {
  if (isBrowser && productsRawCache) return productsRawCache;
  if (isBrowser && productsRawInFlight) return productsRawInFlight;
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

/**
 * Single production-ready Axios provider.
 * - With `VITE_API_STATIC_JSON=true` (temporary mock production): fetches static JSON
 *   responses from `VITE_API_BASE_URL` (e.g. `/mock-api/*.json`) via Axios.
 * - With `VITE_API_STATIC_JSON=false` (live backend): calls standard REST endpoints directly.
 */
export const apiProvider: DataProvider = {
  async listPublishedPages() {
    const { data } = await httpClient.get<PageRecord[]>(endpoint('/pages'), {
      params: env.apiStaticJson ? undefined : { status: 'published' },
    });
    return data.filter((p) => p.status === 'published');
  },

  async getPublishedPageBySlug(slug: string) {
    const normalized = normalizeSlug(slug);
    if (isBrowser && pageCache.has(normalized)) {
      return pageCache.get(normalized) ?? null;
    }
    if (isBrowser && pageInFlight.has(normalized)) {
      return pageInFlight.get(normalized)!;
    }

    const slugSegment = normalized === '/' ? 'home' : encodeURIComponent(normalized.replace(/^\//, ''));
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
      return applyProductQuery(data, filters);
    }
    const { data } = await httpClient.get<ProductRecord[]>('/products', { params: filters });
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
    const { data } = await httpClient.get<NavigationConfig>(endpoint('/navigation'));
    return data;
  },

  async getSiteSettings() {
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
