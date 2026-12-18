/* ==========================================================================
   CMS Database-Compatible Entity & Rendering Contracts
   Mirrors relational backend tables:
   pages | element_types | page_elements | element_presets | page_revisions
   ========================================================================== */

export type PageStatus = 'draft' | 'published' | 'archived';

export type ElementCategory =
  | 'hero'
  | 'editorial'
  | 'navigation'
  | 'catalog'
  | 'conversion';

/**
 * Trusted component keys mapped in src/registry/sectionRegistry.ts.
 * Database records store only structured keys + JSON config — never executable code.
 */
export type SectionComponentKey =
  | 'hero'
  | 'centered_about'
  | 'collection_nav'
  | 'featured_carousel'
  | 'editorial_split'
  | 'contact_band'
  | 'about_hero'
  | 'principles_grid'
  | 'houses_index'
  | 'catalog_gallery'
  | 'product_detail';

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalPath?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'product';
  twitterCard?: 'summary' | 'summary_large_image';
  robots?: string;
  jsonLd?: Record<string, unknown>;
}

/** Logical `pages` table entity */
export interface PageRecord {
  id: string;
  name: string;
  slug: string;
  title: string;
  description: string;
  pageVariant: 'home' | 'inner';
  seoMetadata: SeoMetadata;
  status: PageStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Field schema metadata so the future visual editor can auto-generate inspectors */
export interface ConfigurationSchemaField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'url' | 'image' | 'select' | 'boolean' | 'number' | 'list';
  required?: boolean;
  options?: Array<{ label: string; value: string }>;
  helpText?: string;
}

/** Logical `element_types` table entity (reusable library definition) */
export interface ElementTypeDefinition {
  id: string;
  name: string;
  slug: string;
  componentKey: SectionComponentKey;
  category: ElementCategory;
  description: string;
  defaultConfig: {
    content: Record<string, unknown>;
    settings: Record<string, unknown>;
  };
  configurationSchema: {
    content: ConfigurationSchemaField[];
    settings: ConfigurationSchemaField[];
  };
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** Logical `page_elements` table entity (specific instance placed on a page) */
export interface PageElementInstance<
  TContent extends Record<string, unknown> = Record<string, unknown>,
  TSettings extends Record<string, unknown> = Record<string, unknown>
> {
  id: string;
  pageId: string;
  elementTypeId: string;
  componentKey: SectionComponentKey | string;
  position: number;
  isEnabled: boolean;
  content: TContent;
  settings: TSettings;
  createdAt: string;
  updatedAt: string;
}

/** Logical `element_presets` table entity (reusable starting templates) */
export interface ElementPreset {
  id: string;
  elementTypeId: string;
  componentKey: SectionComponentKey;
  name: string;
  description: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** Logical `page_revisions` table entity (immutable version snapshots) */
export interface PageRevision {
  id: string;
  pageId: string;
  revisionNumber: number;
  pageSnapshot: {
    page: PageRecord;
    elements: PageElementInstance[];
  };
  createdAt: string;
  createdBy: string;
}

/** Hydrated page payload consumed by DynamicPage & PageRenderer */
export interface ResolvedPage {
  page: PageRecord;
  elements: PageElementInstance[];
}

/* ==========================================================================
   Per-Section Typed Content & Settings Contracts
   ========================================================================== */

export interface HeroContent extends Record<string, unknown> {
  title: string;
  intro: string;
  image: string;
  imageAlt: string;
  scrollCueLabel?: string;
  scrollCueHref?: string;
}

export interface HeroSettings extends Record<string, unknown> {
  anchorId?: string;
  objectPosition?: string;
}

export interface CenteredAboutContent extends Record<string, unknown> {
  title: string;
  image: string;
  imageAlt: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface CenteredAboutSettings extends Record<string, unknown> {
  anchorId?: string;
}

export interface CollectionMaisonCard {
  maisonKey: 'hermes' | 'chanel' | 'bottega' | 'loewe';
  name: string;
  description: string;
  countLabel: string;
  image: string;
  href?: string;
}

export interface CollectionNavContent extends Record<string, unknown> {
  title: string;
  lead: string;
  ctaLabel?: string;
  ctaHref?: string;
  maisons: CollectionMaisonCard[];
}

export interface CollectionNavSettings extends Record<string, unknown> {
  anchorId?: string;
  interactionMode?: 'filter' | 'link';
}

export interface FeaturedCarouselContent extends Record<string, unknown> {
  title: string;
  lead: string;
  resetLabel?: string;
}

export interface ProductDataSourceConfig {
  entity: 'products';
  featuredOnly?: boolean;
  maison?: 'hermes' | 'chanel' | 'bottega' | 'loewe' | 'all';
  silhouette?: 'top-handle' | 'flap' | 'crossbody' | 'all';
  hardware?: 'gold' | 'palladium' | 'chain' | 'all';
  sort?: 'curated' | 'year-desc' | 'year-asc' | 'maison-asc' | 'title-asc';
  limit?: number;
  relatedLimit?: number;
}

export interface FeaturedCarouselSettings extends Record<string, unknown> {
  anchorId?: string;
  featuredOnly?: boolean;
  enableMaisonFilter?: boolean;
  dataSource?: ProductDataSourceConfig;
}

export interface EditorialSplitContent extends Record<string, unknown> {
  title: string;
  paragraphs: string[];
  image: string;
  imageAlt: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface EditorialSplitSettings extends Record<string, unknown> {
  anchorId?: string;
  imagePosition?: 'right' | 'left';
}

export interface ContactBandContent extends Record<string, unknown> {
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref?: string;
}

export interface ContactBandSettings extends Record<string, unknown> {
  anchorId?: string;
  ctaAction?: 'open_inquiry' | 'link';
}

export interface AboutHeroContent extends Record<string, unknown> {
  title: string;
  lead: string;
  subcopy?: string;
  image: string;
  imageAlt: string;
}

export interface AboutHeroSettings extends Record<string, unknown> {
  anchorId?: string;
}

export interface PrincipleItem {
  title: string;
  body: string;
}

export interface PrinciplesGridContent extends Record<string, unknown> {
  title: string;
  items: PrincipleItem[];
}

export interface PrinciplesGridSettings extends Record<string, unknown> {
  anchorId?: string;
  columns?: 2 | 3;
}

export interface HouseIndexItem {
  name: string;
  note: string;
  href: string;
}

export interface HousesIndexContent extends Record<string, unknown> {
  title: string;
  ctaLabel?: string;
  ctaHref?: string;
  houses: HouseIndexItem[];
}

export interface HousesIndexSettings extends Record<string, unknown> {
  anchorId?: string;
}

export interface CatalogGalleryContent extends Record<string, unknown> {
  title: string;
  lead: string;
  emptyTitle?: string;
  emptyCopy?: string;
  emptyResetLabel?: string;
}

export interface CatalogGallerySettings extends Record<string, unknown> {
  anchorId?: string;
  enableFilters?: boolean;
  enableSort?: boolean;
  dataSource?: ProductDataSourceConfig;
}

export interface ProductDetailContent extends Record<string, unknown> {
  backLabel?: string;
  backHref?: string;
  inquireLabel?: string;
  inquireNote?: string;
  relatedTitle?: string;
  relatedCtaLabel?: string;
  relatedCtaHref?: string;
}

export interface ProductDetailSettings extends Record<string, unknown> {
  relatedCount?: number;
  enableLightbox?: boolean;
  dataSource?: ProductDataSourceConfig;
}
