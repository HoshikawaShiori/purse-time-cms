import { env } from '../../config/env';
import { invalidateApiCache } from '../../providers/apiProvider';
import type { MediaAsset } from '../../providers/types';
import { httpClient } from '../../services/api/httpClient';
import {
  clearMockOverlay,
  readMockOverlay,
  removeResolvedPageFromOverlay,
  writeMockOverlay,
} from '../../shared/mockStore';
import { deleteMediaBlob, isIndexedDbMediaUrl } from '../../shared/mediaBlobStore';
import type { AnalyticsOverview, ExtendedSiteSettings, InquiryRecord, InquiryStatus } from '../../types/admin';
import type { ProductRecord } from '../../types/catalog';
import type {
  ElementPreset,
  ElementTypeDefinition,
  GlobalElementRecord,
  PageDataSourceConfig,
  PageElementInstance,
  PageRecord,
  PageRevision,
  ResolvedPage,
} from '../../types/cms';
import type { NavigationConfig } from '../../types/site';
import { normalizeSlug } from '../../utils/catalogQuery';
import { extractDynamicParamName, isDynamicSlugPattern } from '../../utils/dynamicRouteMatch';

async function loadBasePages(): Promise<PageRecord[]> {
  const overlay = readMockOverlay();
  const { data: builtIn } = await httpClient.get<PageRecord[]>('/pages.json');
  if (overlay.pages) {
    // Ensure system 404 page is always available to edit even with an existing localStorage overlay
    const has404 = overlay.pages.some((p) => p.slug === '/404' || p.id === 'page-404');
    if (!has404) {
      const builtIn404 = builtIn.find((p) => p.slug === '/404' || p.id === 'page-404');
      if (builtIn404) {
        return [...overlay.pages, builtIn404];
      }
    }
    return overlay.pages;
  }
  return builtIn;
}

async function loadBaseResolvedPage(slug: string): Promise<ResolvedPage | null> {
  const normalized = normalizeSlug(slug);
  const overlay = readMockOverlay();
  if (overlay.resolvedPages?.[normalized]) {
    return overlay.resolvedPages[normalized];
  }
  const seg =
    normalized === '/'
      ? 'home'
      : normalized
          .replace(/^\//, '')
          .split('/')
          .map(encodeURIComponent)
          .join('/');
  try {
    const { data } = await httpClient.get<ResolvedPage>(`/pages/${seg}.json`);
    return data;
  } catch {
    return null;
  }
}

/**
 * Admin CRUD provider:
 * - In mock-production mode (`VITE_API_STATIC_JSON=true`): reads from `public/mock-api/` and
 *   persists all writes into `localStorage` (`purse_time_cms_mock_db_v1`) so edits reflect live
 *   in the storefront preview immediately.
 * - When connected to the future backend (`VITE_API_STATIC_JSON=false`): calls REST endpoints directly.
 */
export const adminApiProvider = {
  /* ==================== PAGES ==================== */
  async listAllPages(): Promise<PageRecord[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<PageRecord[]>('/pages');
      return data;
    }
    return loadBasePages();
  },

  async getPageForEditor(pageId: string): Promise<ResolvedPage | null> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<ResolvedPage>(`/pages/${encodeURIComponent(pageId)}`);
      return data;
    }
    const pages = await loadBasePages();
    const page = pages.find((p) => p.id === pageId);
    if (!page) return null;
    const resolved = await loadBaseResolvedPage(page.slug);
    return resolved ?? { page, elements: [] };
  },

  async createPage(input: {
    name: string;
    slug: string;
    title: string;
    description: string;
    pageVariant: 'home' | 'inner';
    dataSource?: PageDataSourceConfig;
  }): Promise<ResolvedPage> {
    const normalized = normalizeSlug(input.slug);
    const dynamicBySlug = isDynamicSlugPattern(normalized);
    const resolvedDataSource: PageDataSourceConfig | undefined =
      input.dataSource?.enabled || dynamicBySlug
        ? {
            enabled: true,
            entity: input.dataSource?.entity ?? 'product',
            paramName: input.dataSource?.paramName ?? extractDynamicParamName(normalized),
            previewSlug: input.dataSource?.previewSlug ?? 'hermes-kelly-25-red-calfskin',
          }
        : undefined;
    if (!env.apiStaticJson) {
      const { data } = await httpClient.post<ResolvedPage>('/pages', {
        ...input,
        slug: normalized,
        dataSource: resolvedDataSource,
      });
      return data;
    }
    const now = new Date().toISOString();
    const id = `page-${Date.now().toString(36)}`;
    const page: PageRecord = {
      id,
      name: input.name.trim(),
      slug: normalized,
      title: input.title.trim() || `${input.name.trim()} — Purse TIME`,
      description: input.description.trim(),
      pageVariant: input.pageVariant,
      ...(resolvedDataSource ? { dataSource: resolvedDataSource } : {}),
      seoMetadata: {
        title: input.title.trim() || `${input.name.trim()} — Purse TIME`,
        description: input.description.trim(),
        canonicalPath: normalized,
        ogType: 'website',
        twitterCard: 'summary_large_image',
      },
      overrides: {
        header: { mode: 'inherit' },
        footer: { mode: 'inherit' },
        themeMode: 'inherit',
        disableGlobalScripts: false,
      },
      customScripts: { head: '', bodyEnd: '', enabled: false },
      status: 'draft',
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    const resolved: ResolvedPage = { page, elements: [] };
    const pages = await loadBasePages();
    writeMockOverlay({
      pages: [...pages, page],
      resolvedPages: { [normalized]: resolved },
    });
    invalidateApiCache();
    return resolved;
  },

  async savePage(
    page: PageRecord,
    elements: PageElementInstance[],
    options?: { publish?: boolean; author?: string }
  ): Promise<ResolvedPage> {
    const normalized = normalizeSlug(page.slug);
    const now = new Date().toISOString();
    const nextPage: PageRecord = {
      ...page,
      slug: normalized,
      status: options?.publish ? 'published' : page.status,
      publishedAt: options?.publish ? now : page.publishedAt,
      updatedAt: now,
    };
    const nextElements = elements.map((el, idx) => ({
      ...el,
      pageId: nextPage.id,
      position: idx + 1,
      updatedAt: now,
    }));

    if (!env.apiStaticJson) {
      await httpClient.patch(`/pages/${encodeURIComponent(nextPage.id)}`, nextPage);
      await httpClient.put(`/pages/${encodeURIComponent(nextPage.id)}/elements`, nextElements);
      if (options?.publish) {
        await httpClient.post(`/pages/${encodeURIComponent(nextPage.id)}/publish`);
      }
      return { page: nextPage, elements: nextElements };
    }

    const pages = await loadBasePages();
    const existing = pages.find((p) => p.id === nextPage.id);
    const nextPages = existing
      ? pages.map((p) => (p.id === nextPage.id ? nextPage : p))
      : [...pages, nextPage];

    const overlay = readMockOverlay();
    const existingRevs = overlay.revisions ?? (await this.listPageRevisions(nextPage.id));
    const pageRevs = existingRevs.filter((r) => r.pageId === nextPage.id);
    const nextRevision: PageRevision = {
      id: `rev-${Date.now().toString(36)}`,
      pageId: nextPage.id,
      revisionNumber: pageRevs.length + 1,
      pageSnapshot: { page: nextPage, elements: nextElements },
      createdAt: now,
      createdBy: options?.author ?? 'Showroom Admin',
    };

    const resolved: ResolvedPage = { page: nextPage, elements: nextElements };
    if (existing && normalizeSlug(existing.slug) !== normalized) {
      removeResolvedPageFromOverlay(normalizeSlug(existing.slug));
    }
    writeMockOverlay({
      pages: nextPages,
      resolvedPages: { [normalized]: resolved },
      revisions: options?.publish ? [...existingRevs, nextRevision] : existingRevs,
    });
    invalidateApiCache();
    return resolved;
  },

  async deletePage(pageId: string): Promise<void> {
    if (!env.apiStaticJson) {
      await httpClient.delete(`/pages/${encodeURIComponent(pageId)}`);
      return;
    }
    const pages = await loadBasePages();
    const target = pages.find((p) => p.id === pageId);
    if (target) {
      removeResolvedPageFromOverlay(normalizeSlug(target.slug));
    }
    writeMockOverlay({ pages: pages.filter((p) => p.id !== pageId) });
    invalidateApiCache();
  },

  async listPageRevisions(pageId: string): Promise<PageRevision[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<PageRevision[]>(
        `/pages/${encodeURIComponent(pageId)}/revisions`
      );
      return data;
    }
    const overlay = readMockOverlay();
    const all = overlay.revisions ?? (await httpClient.get<PageRevision[]>('/revisions.json')).data;
    return all.filter((r) => r.pageId === pageId).sort((a, b) => b.revisionNumber - a.revisionNumber);
  },

  /* ==================== ELEMENTS & GLOBAL ELEMENTS ==================== */
  async listElementTypes(): Promise<ElementTypeDefinition[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<ElementTypeDefinition[]>('/elements');
      return data;
    }
    const overlay = readMockOverlay();
    const { data: builtIn } = await httpClient.get<ElementTypeDefinition[]>('/elements.json');
    if (overlay.elementTypes) {
      const existingIds = new Set(overlay.elementTypes.map((t) => t.id));
      const additions = builtIn.filter((t) => !existingIds.has(t.id));
      return additions.length > 0 ? [...overlay.elementTypes, ...additions] : overlay.elementTypes;
    }
    return builtIn;
  },

  async listElementPresets(): Promise<ElementPreset[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<ElementPreset[]>('/element-presets');
      return data;
    }
    const overlay = readMockOverlay();
    const { data: builtIn } = await httpClient.get<ElementPreset[]>('/element-presets.json');
    if (overlay.elementPresets) {
      const existingIds = new Set(overlay.elementPresets.map((p) => p.id));
      const additions = builtIn.filter((p) => !existingIds.has(p.id));
      return additions.length > 0
        ? [...overlay.elementPresets, ...additions]
        : overlay.elementPresets;
    }
    return builtIn;
  },

  async createElementPreset(
    preset: Omit<ElementPreset, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ElementPreset> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.post<ElementPreset>('/element-presets', preset);
      return data;
    }
    const now = new Date().toISOString();
    const created: ElementPreset = {
      ...preset,
      id: `preset-${Date.now().toString(36)}`,
      createdAt: now,
      updatedAt: now,
    };
    const all = await this.listElementPresets();
    writeMockOverlay({ elementPresets: [...all, created] });
    return created;
  },

  async listGlobalElements(): Promise<GlobalElementRecord[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<GlobalElementRecord[]>('/global-elements');
      return data;
    }
    const overlay = readMockOverlay();
    if (overlay.globalElements) {
      const requiredSlots = ['header', 'menu', 'footer', 'modal'] as const;
      const missingSlots = requiredSlots.filter(
        (slot) => !overlay.globalElements!.some((g) => g.slot === slot)
      );
      if (missingSlots.length === 0) {
        return overlay.globalElements;
      }
      const { data } = await httpClient.get<GlobalElementRecord[]>('/admin/global-elements.json');
      const seeded = data.filter((g) =>
        missingSlots.includes(g.slot as (typeof requiredSlots)[number])
      );
      const merged = [...overlay.globalElements, ...seeded];
      writeMockOverlay({ globalElements: merged });
      return merged;
    }
    const { data } = await httpClient.get<GlobalElementRecord[]>('/admin/global-elements.json');
    return data;
  },

  async saveGlobalElement(record: GlobalElementRecord): Promise<GlobalElementRecord> {
    const now = new Date().toISOString();
    const next: GlobalElementRecord = { ...record, updatedAt: now };
    if (!env.apiStaticJson) {
      const { data } = await httpClient.patch<GlobalElementRecord>(
        `/global-elements/${encodeURIComponent(record.id)}`,
        next
      );
      return data;
    }
    const all = await this.listGlobalElements();
    const exists = all.some((g) => g.id === next.id);
    const updated = exists ? all.map((g) => (g.id === next.id ? next : g)) : [...all, next];
    writeMockOverlay({ globalElements: updated });
    invalidateApiCache();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pt:site-settings-updated'));
    }
    return next;
  },

  async setDefaultGlobalElement(id: string, slot: GlobalElementRecord['slot']): Promise<GlobalElementRecord[]> {
    const now = new Date().toISOString();
    if (!env.apiStaticJson) {
      const { data } = await httpClient.post<GlobalElementRecord[]>(
        `/global-elements/${encodeURIComponent(id)}/set-default`,
        { slot }
      );
      return data;
    }
    const all = await this.listGlobalElements();
    const updated = all.map((item) => {
      if (item.slot !== slot) return item;
      const shouldBeDefault = item.id === id;
      if (Boolean(item.isDefaultForSlot) === shouldBeDefault) return item;
      return { ...item, isDefaultForSlot: shouldBeDefault, updatedAt: now };
    });
    writeMockOverlay({ globalElements: updated });
    invalidateApiCache();
    return updated;
  },

  async deleteGlobalElement(id: string): Promise<void> {
    if (!env.apiStaticJson) {
      await httpClient.delete(`/global-elements/${encodeURIComponent(id)}`);
      return;
    }
    const all = await this.listGlobalElements();
    writeMockOverlay({ globalElements: all.filter((g) => g.id !== id) });
    invalidateApiCache();
  },

  /* ==================== PRODUCTS ==================== */
  async listProducts(): Promise<ProductRecord[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<ProductRecord[]>('/products');
      return data;
    }
    const overlay = readMockOverlay();
    if (overlay.products) return overlay.products;
    const { data } = await httpClient.get<ProductRecord[]>('/products.json');
    return data;
  },

  async saveProduct(product: ProductRecord): Promise<ProductRecord> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.patch<ProductRecord>(
        `/products/${encodeURIComponent(product.id)}`,
        product
      );
      return data;
    }
    const all = await this.listProducts();
    const exists = all.some((p) => p.id === product.id);
    const updated = exists
      ? all.map((p) => (p.id === product.id ? product : p))
      : [...all, product];
    writeMockOverlay({ products: updated });
    invalidateApiCache();
    return product;
  },

  async deleteProduct(id: string): Promise<void> {
    if (!env.apiStaticJson) {
      await httpClient.delete(`/products/${encodeURIComponent(id)}`);
      return;
    }
    const all = await this.listProducts();
    writeMockOverlay({ products: all.filter((p) => p.id !== id) });
    invalidateApiCache();
  },

  /* ==================== ANALYTICS, INQUIRIES, MEDIA, SETTINGS ==================== */
  async getAnalyticsOverview(): Promise<AnalyticsOverview> {
    const path = env.apiStaticJson ? '/admin/analytics.json' : '/analytics/overview';
    const { data } = await httpClient.get<AnalyticsOverview>(path);
    const [products, pages, inquiries] = await Promise.all([
      this.listProducts(),
      this.listAllPages(),
      this.listInquiries(),
    ]);
    return {
      ...data,
      kpis: {
        ...data.kpis,
        totalProducts: products.length,
        featuredProducts: products.filter((p) => p.featured).length,
        publishedPages: pages.filter((p) => p.status === 'published').length,
        inquiries30d: Math.max(data.kpis.inquiries30d, inquiries.length),
      },
    };
  },

  async listInquiries(): Promise<InquiryRecord[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<InquiryRecord[]>('/inquiries');
      return data;
    }
    const overlay = readMockOverlay();
    if (overlay.inquiries) return overlay.inquiries;
    const { data } = await httpClient.get<InquiryRecord[]>('/admin/inquiries.json');
    return data;
  },

  async updateInquiry(id: string, patch: { status?: InquiryStatus; notes?: string }): Promise<InquiryRecord> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.patch<InquiryRecord>(
        `/inquiries/${encodeURIComponent(id)}`,
        patch
      );
      return data;
    }
    const all = await this.listInquiries();
    const updated = all.map((inq) => (inq.id === id ? { ...inq, ...patch } : inq));
    writeMockOverlay({ inquiries: updated });
    return updated.find((i) => i.id === id)!;
  },

  async listMedia(): Promise<MediaAsset[]> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.get<MediaAsset[]>('/media');
      return data;
    }
    const overlay = readMockOverlay();
    if (overlay.media) return overlay.media;
    const { data } = await httpClient.get<MediaAsset[]>('/media.json');
    return data;
  },

  async addMedia(asset: Omit<MediaAsset, 'id'> & { id?: string }): Promise<MediaAsset> {
    if (!env.apiStaticJson) {
      const { id: _ignored, ...payload } = asset;
      const { data } = await httpClient.post<MediaAsset>('/media', payload);
      return data;
    }
    const created: MediaAsset = {
      ...asset,
      id: asset.id ?? `media-${Date.now().toString(36)}`,
      createdAt: asset.createdAt ?? new Date().toISOString(),
    };
    const all = await this.listMedia();
    writeMockOverlay({ media: [created, ...all] });
    return created;
  },

  async deleteMedia(id: string): Promise<void> {
    if (!env.apiStaticJson) {
      await httpClient.delete(`/media/${encodeURIComponent(id)}`);
      return;
    }
    const all = await this.listMedia();
    const target = all.find((m) => m.id === id);
    writeMockOverlay({ media: all.filter((m) => m.id !== id) });
    if (target && isIndexedDbMediaUrl(target.url)) {
      await deleteMediaBlob(target.url);
    } else {
      await deleteMediaBlob(id);
    }
  },

  async getSiteSettings(): Promise<ExtendedSiteSettings> {
    if (env.apiStaticJson) {
      const overlay = readMockOverlay();
      if (overlay.siteSettings) return overlay.siteSettings;
      const { data } = await httpClient.get<ExtendedSiteSettings>('/site-settings.json');
      return {
        siteUrl: env.siteUrl,
        defaultSeoTitleSuffix: ' | Purse TIME',
        customScripts: { head: '', bodyEnd: '', enabled: false },
        ...data,
      };
    }
    const { data } = await httpClient.get<ExtendedSiteSettings>('/site-settings');
    return data;
  },

  async saveSiteSettings(settings: ExtendedSiteSettings): Promise<ExtendedSiteSettings> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.patch<ExtendedSiteSettings>('/site-settings', settings);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('pt:site-settings-updated'));
      }
      return data;
    }
    writeMockOverlay({ siteSettings: settings });
    invalidateApiCache();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pt:site-settings-updated'));
    }
    return settings;
  },

  async getNavigation(): Promise<NavigationConfig> {
    if (env.apiStaticJson) {
      const overlay = readMockOverlay();
      if (overlay.navigation) return overlay.navigation;
      const { data } = await httpClient.get<NavigationConfig>('/navigation.json');
      return data;
    }
    const { data } = await httpClient.get<NavigationConfig>('/navigation');
    return data;
  },

  async saveNavigation(nav: NavigationConfig): Promise<NavigationConfig> {
    if (!env.apiStaticJson) {
      const { data } = await httpClient.patch<NavigationConfig>('/navigation', nav);
      return data;
    }
    writeMockOverlay({ navigation: nav });
    invalidateApiCache();
    return nav;
  },

  resetDemoData(): void {
    clearMockOverlay();
    invalidateApiCache();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pt:site-settings-updated'));
    }
  },
};
