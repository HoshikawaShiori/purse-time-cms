import type React from 'react';
import { AboutHeroSection } from '../components/sections/AboutHeroSection/AboutHeroSection';
import { CatalogGallerySection } from '../components/sections/CatalogGallerySection/CatalogGallerySection';
import { CenteredAboutSection } from '../components/sections/CenteredAboutSection/CenteredAboutSection';
import { CollectionNavSection } from '../components/sections/CollectionNavSection/CollectionNavSection';
import { ContactBandSection } from '../components/sections/ContactBandSection/ContactBandSection';
import { EditorialSplitSection } from '../components/sections/EditorialSplitSection/EditorialSplitSection';
import { FeaturedCarouselSection } from '../components/sections/FeaturedCarouselSection/FeaturedCarouselSection';
import { HeroSection, type SectionComponentProps } from '../components/sections/HeroSection/HeroSection';
import { HousesIndexSection } from '../components/sections/HousesIndexSection/HousesIndexSection';
import { PrinciplesGridSection } from '../components/sections/PrinciplesGridSection/PrinciplesGridSection';
import { ProductDetailSection } from '../components/sections/ProductDetailSection/ProductDetailSection';
import type { SectionComponentKey } from '../types/cms';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySectionComponent = React.ComponentType<SectionComponentProps<any, any>>;

/**
 * Trusted map from CMS `component_key` values to frontend React section components.
 * Unknown keys are never evaluated or executed — they degrade safely in PageRenderer.
 */
export const sectionRegistry: Record<SectionComponentKey, AnySectionComponent> = {
  hero: HeroSection,
  centered_about: CenteredAboutSection,
  collection_nav: CollectionNavSection,
  featured_carousel: FeaturedCarouselSection,
  editorial_split: EditorialSplitSection,
  contact_band: ContactBandSection,
  about_hero: AboutHeroSection,
  principles_grid: PrinciplesGridSection,
  houses_index: HousesIndexSection,
  catalog_gallery: CatalogGallerySection,
  product_detail: ProductDetailSection,
};

export function isRegisteredComponentKey(key: string): key is SectionComponentKey {
  return Object.prototype.hasOwnProperty.call(sectionRegistry, key);
}

export function resolveSectionComponent(key: string): AnySectionComponent | null {
  return isRegisteredComponentKey(key) ? sectionRegistry[key] : null;
}
