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
  | 'about_hero'
  | 'split_showcase_hero'
  | 'minimal_banner_hero'
  | 'editorial_film_hero'
  | 'centered_about'
  | 'editorial_split'
  | 'principles_grid'
  | 'lookbook_gallery'
  | 'faq_accordion'
  | 'custom_element'
  | 'collection_nav'
  | 'houses_index'
  | 'style_category_strip'
  | 'quick_jump_bar'
  | 'editorial_link_directory'
  | 'featured_carousel'
  | 'catalog_gallery'
  | 'product_detail'
  | 'spotlight_piece'
  | 'new_arrivals_grid'
  | 'contact_band'
  | 'custom_form'
  | 'concierge_cta_split'
  | 'showroom_steps'
  | 'trust_statement_band';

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

export type ElementScope = 'global' | 'page';
export type ShellSlot = 'header' | 'footer' | 'menu' | 'section' | 'modal';
export type OverrideMode = 'inherit' | 'override' | 'hidden';
export type LogoDisplayMode = 'site_default' | 'custom_image' | 'text_only' | 'hidden';
export type MobileMenuLayoutStyle = 'fullscreen' | 'drawer_right' | 'drawer_left';
export type MobileMenuThemePreset = 'navy' | 'obsidian' | 'ivory' | 'custom';
export type MobileMenuDrawerWidth = 'sm' | 'md' | 'lg';
export type MobileMenuFontStyle = 'script' | 'serif' | 'sans';
export type MobileMenuBackdropStyle = 'dark' | 'blur' | 'subtle';
export type ModalSize = 'sm' | 'md' | 'lg' | 'fullscreen';

export type ModalTriggerType =
  | 'manual'
  | 'time_delay'
  | 'scroll_depth'
  | 'scroll_section'
  | 'exit_intent'
  | 'inactivity'
  | 'page_load';

export type ModalTriggerFrequency =
  | 'once_session'
  | 'once_days'
  | 'once_per_page'
  | 'always';

export type ModalTriggerDevice = 'all' | 'desktop' | 'mobile';
export type ModalPageScope = 'all' | 'include' | 'exclude';

export interface ModalTriggerRule {
  id?: string;
  enabled: boolean;
  /** Target modal ID for page-specific rules (`'inquiry'` opens the built-in Contact/Inquiry modal). */
  modalId?: string;
  triggerType: ModalTriggerType;
  /** Seconds to wait for `time_delay`, `inactivity`, or optional settle delay for `page_load`. */
  delaySeconds?: number;
  /** Scroll depth percentage (5–100) for `scroll_depth`. */
  scrollPercent?: number;
  /** Target element anchor ID (without `#`) for `scroll_section`. */
  sectionId?: string;
  /** How often a visitor can see this automatically triggered modal. */
  frequency?: ModalTriggerFrequency;
  /** Number of days to wait before showing again when `frequency === 'once_days'`. */
  cooldownDays?: number;
  /** Device viewport filter. */
  device?: ModalTriggerDevice;
  /** Global modal page targeting (ignored for page-specific rules). */
  pageScope?: ModalPageScope;
  /** Slugs or dynamic patterns (e.g. `/gallery`, `/testpage/:slug`, `/product/*`) for `include`/`exclude`. */
  targetPages?: string[];
  /** Minimum seconds on page before scroll/exit triggers arm (default 2). */
  minTimeOnPageSeconds?: number;
}

export interface MobileMenuCtaConfig {
  enabled: boolean;
  label: string;
  href?: string;
  action?: 'navigate' | 'scroll_section' | 'open_modal' | 'open_inquiry';
  targetBlank?: boolean;
  sectionId?: string;
  modalId?: string;
}

export interface CtaActionSettings {
  ctaAction?: 'navigate' | 'link' | 'scroll_section' | 'open_modal' | 'open_inquiry';
  ctaSectionId?: string;
  ctaModalId?: string;
  ctaTargetBlank?: boolean;
}

export interface BrandLogoConfig {
  /** 'site_default' uses global site brand logos; 'custom_image' overrides with custom URL(s); 'text_only' renders brand wordmark; 'hidden' omits logo */
  mode: LogoDisplayMode;
  /** Primary custom logo image URL (light background / footer / menu, or universal fallback) */
  logoUrl?: string;
  /** Optional dark-background unscrolled logo URL (Header only; falls back to logoUrl) */
  logoDarkUrl?: string;
  /** Optional scrolled/floating color logo URL (Header only; falls back to logoUrl) */
  logoScrollUrl?: string;
  /** Optional logo alt text override */
  logoAlt?: string;
  /** Optional click destination URL override */
  logoHref?: string;
  /** Whether to show the brand name text alongside the logo (Footer & Mobile/Side Menu) */
  showBrandText?: boolean;
}

export interface ShellSlotOverride {
  mode: OverrideMode;
  globalElementId?: string;
  inlineConfig?: Record<string, unknown>;
}

export interface CustomScriptsConfig {
  head?: string;
  bodyEnd?: string;
  enabled: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface PageOverrides {
  header?: ShellSlotOverride;
  footer?: ShellSlotOverride;
  menu?: ShellSlotOverride;
  themeMode?: 'inherit' | 'light' | 'dark';
  disableGlobalScripts?: boolean;
  /** Suppress site-wide automatic modal triggers on this specific page (manual click buttons still work). */
  disableGlobalModalTriggers?: boolean;
  /** Page-specific automatic modal triggers that run only on this page. */
  modalTriggers?: ModalTriggerRule[];
}

/** Stored in `global_elements` table — reusable across pages */
export interface GlobalElementRecord {
  id: string;
  name: string;
  slot: ShellSlot;
  componentKey: SectionComponentKey | 'site_header' | 'site_footer' | 'site_menu' | string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  isDefaultForSlot?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Logical `pages` table entity */
export interface PageDataSourceConfig {
  enabled: boolean;
  /** Entity resolved from the dynamic URL parameter (e.g. `:slug`) */
  entity: 'product';
  /** Dynamic route segment parameter name without colon (default: 'slug') */
  paramName?: string;
  /** Sample product slug used inside the Admin Page Editor preview and "Open live" link */
  previewSlug?: string;
}

export interface PageRecord {
  id: string;
  name: string;
  slug: string;
  title: string;
  description: string;
  pageVariant: 'home' | 'inner';
  seoMetadata: SeoMetadata;
  overrides?: PageOverrides;
  customScripts?: CustomScriptsConfig;
  /** Optional dynamic data source binding (e.g. `/testpage/:slug` pulling a handbag record) */
  dataSource?: PageDataSourceConfig;
  status: PageStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Field schema metadata so the visual editor auto-generates inspectors */
export interface ConfigurationSchemaField {
  key: string;
  label: string;
  type:
    | 'text'
    | 'textarea'
    | 'richtext'
    | 'url'
    | 'image'
    | 'select'
    | 'boolean'
    | 'number'
    | 'list'
    | 'product_query';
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
  /** Optional link to a GlobalElementRecord; when set, renders shared global content/settings */
  globalElementId?: string | null;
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
  /** Populated at runtime when a dynamic route pattern (e.g. `/testpage/:slug`) matches a URL. */
  matchedParams?: Record<string, string>;
  /** Convenience value for the primary dynamic parameter (usually `slug`). */
  matchedSlugValue?: string;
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

export type ElementBackgroundType = 'inherit' | 'color' | 'gradient' | 'image' | 'video';

export interface ElementThemeOverride {
  enabled: boolean;
  backgroundType?: ElementBackgroundType;
  backgroundColor?: string;
  backgroundGradient?: string;
  backgroundImageUrl?: string;
  backgroundVideoUrl?: string;
  backgroundVideoPoster?: string;
  backgroundVideoMuted?: boolean;
  backgroundVideoLoop?: boolean;
  backgroundPosition?: string;
  backgroundSize?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  headingColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
  borderColor?: string;
}

export interface HeroSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  objectPosition?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  secondaryCtaAction?: 'navigate' | 'link' | 'scroll_section' | 'open_modal' | 'open_inquiry';
  secondaryCtaSectionId?: string;
  secondaryCtaModalId?: string;
  secondaryCtaTargetBlank?: boolean;
}

export interface CenteredAboutContent extends Record<string, unknown> {
  title: string;
  image: string;
  imageAlt: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface CenteredAboutSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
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

export interface CollectionNavSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  interactionMode?: 'filter' | 'link';
  customCss?: string;
  themeOverride?: ElementThemeOverride;
}

export interface FeaturedCarouselContent extends Record<string, unknown> {
  title: string;
  lead: string;
  resetLabel?: string;
}

export type GraphqlVariableValueType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'string_list'
  | 'json';

export type GraphqlVariableSource = 'static' | 'route_slug' | 'url_param';

export interface CustomGraphqlVariable {
  id: string;
  /** GraphQL variable name without leading `$` (e.g. `minYear`, `region`, `tags`) */
  name: string;
  type: GraphqlVariableValueType;
  /** Where the variable value comes from at runtime */
  source?: GraphqlVariableSource;
  /** Static value (or fallback when `source` is `route_slug` or `url_param`) */
  value: string;
  /** URL search parameter key when `source === 'url_param'` */
  sourceKey?: string;
}

export interface QueryVariablesConfig {
  /** Enable GraphQL query variables for this dynamic element */
  enabled: boolean;
  /** GraphQL operation name sent in the POST /graphql payload (default: `GetProducts`) */
  operationName?: string;
  /** Optional custom GraphQL query document; defaults to the standard Purse TIME query */
  queryDocument?: string;
  /** GraphQL variable names (without leading `$`); empty string omits that variable */
  maisonVar?: string;
  silhouetteVar?: string;
  hardwareVar?: string;
  sortVar?: string;
  searchVar?: string;
  pageVar?: string;
  pageSizeVar?: string;
  limitVar?: string;
  featuredVar?: string;
  idsVar?: string;
  slugVar?: string;
  /** Extra typed GraphQL variables merged into `variables` */
  customVariables?: CustomGraphqlVariable[];
  /** Optional raw JSON object merged into the GraphQL `variables` payload */
  rawVariablesJson?: string;
  /** Optional convenience: also sync interactive filter/page variables with browser URL */
  syncToUrl?: boolean;
  /** Optional legacy/URL parameter prefix */
  prefix?: string;
  /** Legacy URL parameter field aliases (still supported seamlessly) */
  maisonParam?: string;
  silhouetteParam?: string;
  hardwareParam?: string;
  sortParam?: string;
  searchParam?: string;
  pageParam?: string;
  limitParam?: string;
  featuredParam?: string;
  itemParam?: string;
}

export interface ProductDataSourceConfig {
  entity: 'products';
  /** 'dynamic' pulls live from catalog (priority pieces first); 'manual' uses selectedIds */
  selectionMode?: 'dynamic' | 'manual';
  selectedIds?: string[];
  featuredOnly?: boolean;
  maison?: string;
  silhouette?: string;
  hardware?: string;
  search?: string;
  sort?: 'curated' | 'year-desc' | 'year-asc' | 'maison-asc' | 'title-asc';
  limit?: number;
  relatedLimit?: number;
  /** Pagination controls for dynamic collection elements */
  enablePagination?: boolean;
  pageSize?: number;
  /** URL query variable binding & naming configuration */
  queryVariables?: QueryVariablesConfig;
}

export type CustomElementDataSourceMode = 'none' | 'collection' | 'single_product';

export interface SingleProductDataSourceConfig {
  entity: 'product';
  /** 'specific' binds to one chosen listing; 'query_or_route' reads from dynamic route `:slug` or URL param with fallback */
  lookupMode: 'specific' | 'query_or_route';
  productId?: string;
  productSlug?: string;
  /** URL query parameter name when lookupMode === 'query_or_route' (default: 'piece') */
  queryParam?: string;
  /** GraphQL operation name for single-product queries (default: 'GetProductBySlug') */
  graphqlOperationName?: string;
  /** GraphQL variable name bound to the product slug (without `$`, default: 'slug') */
  graphqlSlugVar?: string;
  /** Additional custom GraphQL variables sent with this single-product query */
  customVariables?: CustomGraphqlVariable[];
}

export interface FeaturedCarouselSettings extends Record<string, unknown> {
  anchorId?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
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

export interface EditorialSplitSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  imagePosition?: 'right' | 'left';
  customCss?: string;
  themeOverride?: ElementThemeOverride;
}

export interface ContactBandContent extends Record<string, unknown> {
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref?: string;
}

export interface ContactBandSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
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
  customCss?: string;
  themeOverride?: ElementThemeOverride;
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
  customCss?: string;
  themeOverride?: ElementThemeOverride;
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

export interface HousesIndexSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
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
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  enableFilters?: boolean;
  enableSort?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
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
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  relatedCount?: number;
  enableLightbox?: boolean;
  dataSource?: ProductDataSourceConfig;
}

export interface CustomElementContent extends Record<string, unknown> {
  title?: string;
  htmlTemplate: string;
  emptyHtml?: string;
}

export interface CustomElementSettings extends Record<string, unknown> {
  anchorId?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  dataSourceMode?: CustomElementDataSourceMode;
  dataSource?: ProductDataSourceConfig;
  singleProductSource?: SingleProductDataSourceConfig;
  enableFilters?: boolean;
  enableSort?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
}

export type FormFieldType = 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'checkbox' | 'date';

export interface FormFieldConfig {
  id: string;
  name: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required?: boolean;
  width?: 'full' | 'half';
  options?: string[];
}

export interface CustomFormContent extends Record<string, unknown> {
  title: string;
  intro?: string;
  fields: FormFieldConfig[];
  submitLabel: string;
  successTitle?: string;
  successMessage?: string;
}

export interface CustomFormSettings extends Record<string, unknown> {
  anchorId?: string;
  layout?: 'single' | 'two_column' | 'split_intro';
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  customHtmlEnabled?: boolean;
  customHtmlTemplate?: string;
}

export interface CmsModalContent extends Record<string, unknown> {
  title?: string;
  body?: string;
  image?: string;
  imageAlt?: string;
  closeButtonLabel?: string;
  primaryCta?: MobileMenuCtaConfig;
  embedForm?: boolean;
  formFields?: FormFieldConfig[];
  formSubmitLabel?: string;
  formSuccessMessage?: string;
  htmlTemplate?: string;
  customHtmlMode?: boolean;
}

export interface CmsModalSettings extends Record<string, unknown> {
  size?: ModalSize;
  themePreset?: MobileMenuThemePreset;
  backgroundColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
  backdropStyle?: MobileMenuBackdropStyle;
  trigger?: ModalTriggerRule;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
}
