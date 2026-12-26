import type React from 'react';
import { AboutHeroSection } from '../components/sections/AboutHeroSection/AboutHeroSection';
import { CatalogGallerySection } from '../components/sections/CatalogGallerySection/CatalogGallerySection';
import { CenteredAboutSection } from '../components/sections/CenteredAboutSection/CenteredAboutSection';
import { CollectionNavSection } from '../components/sections/CollectionNavSection/CollectionNavSection';
import { ConciergeCtaSplitSection } from '../components/sections/ConciergeCtaSplitSection/ConciergeCtaSplitSection';
import { ContactBandSection } from '../components/sections/ContactBandSection/ContactBandSection';
import { CustomElementSection } from '../components/sections/CustomElementSection/CustomElementSection';
import { CustomFormSection } from '../components/sections/CustomFormSection/CustomFormSection';
import { EditorialFilmHeroSection } from '../components/sections/EditorialFilmHeroSection/EditorialFilmHeroSection';
import { EditorialLinkDirectorySection } from '../components/sections/EditorialLinkDirectorySection/EditorialLinkDirectorySection';
import { EditorialSplitSection } from '../components/sections/EditorialSplitSection/EditorialSplitSection';
import { FaqAccordionSection } from '../components/sections/FaqAccordionSection/FaqAccordionSection';
import { FeaturedCarouselSection } from '../components/sections/FeaturedCarouselSection/FeaturedCarouselSection';
import { HeroSection, type SectionComponentProps } from '../components/sections/HeroSection/HeroSection';
import { HousesIndexSection } from '../components/sections/HousesIndexSection/HousesIndexSection';
import { LookbookGallerySection } from '../components/sections/LookbookGallerySection/LookbookGallerySection';
import { MinimalBannerHeroSection } from '../components/sections/MinimalBannerHeroSection/MinimalBannerHeroSection';
import { NewArrivalsGridSection } from '../components/sections/NewArrivalsGridSection/NewArrivalsGridSection';
import { PrinciplesGridSection } from '../components/sections/PrinciplesGridSection/PrinciplesGridSection';
import { ProductDetailSection } from '../components/sections/ProductDetailSection/ProductDetailSection';
import { QuickJumpBarSection } from '../components/sections/QuickJumpBarSection/QuickJumpBarSection';
import { ShowroomStepsSection } from '../components/sections/ShowroomStepsSection/ShowroomStepsSection';
import { SplitShowcaseHeroSection } from '../components/sections/SplitShowcaseHeroSection/SplitShowcaseHeroSection';
import { SpotlightPieceSection } from '../components/sections/SpotlightPieceSection/SpotlightPieceSection';
import { StyleCategoryStripSection } from '../components/sections/StyleCategoryStripSection/StyleCategoryStripSection';
import { TrustStatementBandSection } from '../components/sections/TrustStatementBandSection/TrustStatementBandSection';
import type { SectionComponentKey } from '../types/cms';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySectionComponent = React.ComponentType<SectionComponentProps<any, any>>;

/**
 * Trusted map from CMS `component_key` values to frontend React section components.
 * Unknown keys are never evaluated or executed — they degrade safely in PageRenderer.
 * New custom elements can be registered via `registerSectionComponent(key, Component)`.
 */
export const sectionRegistry: Record<string, AnySectionComponent> = {
  /* Hero (5) */
  hero: HeroSection,
  about_hero: AboutHeroSection,
  split_showcase_hero: SplitShowcaseHeroSection,
  minimal_banner_hero: MinimalBannerHeroSection,
  editorial_film_hero: EditorialFilmHeroSection,
  /* Editorial (6) */
  centered_about: CenteredAboutSection,
  editorial_split: EditorialSplitSection,
  principles_grid: PrinciplesGridSection,
  lookbook_gallery: LookbookGallerySection,
  faq_accordion: FaqAccordionSection,
  custom_element: CustomElementSection,
  /* Navigation (5) */
  collection_nav: CollectionNavSection,
  houses_index: HousesIndexSection,
  style_category_strip: StyleCategoryStripSection,
  quick_jump_bar: QuickJumpBarSection,
  editorial_link_directory: EditorialLinkDirectorySection,
  /* Catalog (5) */
  featured_carousel: FeaturedCarouselSection,
  catalog_gallery: CatalogGallerySection,
  product_detail: ProductDetailSection,
  spotlight_piece: SpotlightPieceSection,
  new_arrivals_grid: NewArrivalsGridSection,
  /* Conversion (5) */
  contact_band: ContactBandSection,
  custom_form: CustomFormSection,
  concierge_cta_split: ConciergeCtaSplitSection,
  showroom_steps: ShowroomStepsSection,
  trust_statement_band: TrustStatementBandSection,
};

/** Register a new CMS section component dynamically without editing core registry files. */
export function registerSectionComponent(
  key: SectionComponentKey | (string & {}),
  component: AnySectionComponent
): void {
  const normalized = key.trim();
  if (!normalized) return;
  sectionRegistry[normalized] = component;
}

export function listRegisteredComponentKeys(): string[] {
  return Object.keys(sectionRegistry);
}

export function isRegisteredComponentKey(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(sectionRegistry, key);
}

export function resolveSectionComponent(key: string): AnySectionComponent | null {
  return isRegisteredComponentKey(key) ? sectionRegistry[key] : null;
}
