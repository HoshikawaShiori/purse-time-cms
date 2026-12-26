import type {
  ElementPreset,
  ElementTypeDefinition,
  PageElementInstance,
  PageRecord,
  PageRevision,
  ResolvedPage,
} from '../types/cms';
import type { CatalogFilterParams, ProductRecord } from '../types/catalog';
import type { InquiryPayload, InquiryResult, NavigationConfig, SiteSettings } from '../types/site';

export type MediaKind = 'image' | 'video';
export type MediaStorageProvider = 'local-mock' | 'external-url' | 'cdn';

export interface MediaAsset {
  id: string;
  url: string;
  alt: string;
  width?: number;
  height?: number;
  kind?: MediaKind;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  storageProvider?: MediaStorageProvider;
  cdnKey?: string;
  posterUrl?: string;
  createdAt?: string;
}

/**
 * Repository boundary separating UI & services from the underlying data source.
 * Implemented by `mockProvider` (current) and `apiProvider` (future REST backend).
 */
export interface DataProvider {
  /* Pages */
  listPublishedPages(): Promise<PageRecord[]>;
  getPublishedPageBySlug(slug: string): Promise<ResolvedPage | null>;
  getPageRevisions(pageId: string): Promise<PageRevision[]>;

  /* Element library & page element instances */
  listElementTypes(): Promise<ElementTypeDefinition[]>;
  getElementTypeById(id: string): Promise<ElementTypeDefinition | null>;
  listElementPresets(elementTypeId?: string): Promise<ElementPreset[]>;
  listPageElements(pageId: string): Promise<PageElementInstance[]>;

  /* Showroom catalog */
  listProducts(filters?: CatalogFilterParams): Promise<ProductRecord[]>;
  getProductById(id: string): Promise<ProductRecord | null>;
  getProductBySlug(slug: string): Promise<ProductRecord | null>;

  /* Site shell & inquiries */
  getNavigation(): Promise<NavigationConfig>;
  getSiteSettings(): Promise<SiteSettings>;
  listMedia(): Promise<MediaAsset[]>;
  submitInquiry(payload: InquiryPayload): Promise<InquiryResult>;
}
