export type MaisonKey = 'hermes' | 'chanel' | 'bottega' | 'loewe';
export type SilhouetteKey = 'top-handle' | 'flap' | 'crossbody';
export type HardwareKey = 'gold' | 'palladium' | 'chain';
export type CatalogSortKey = 'curated' | 'year-desc' | 'year-asc' | 'maison-asc' | 'title-asc';

export interface ProductPhoto {
  src: string;
  thumb: string;
  alt: string;
  pos?: string;
}

export interface ProductRecord {
  id: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  order: number;
  featured: boolean;
  maisonKey: MaisonKey;
  maison: string;
  title: string;
  fullName: string;
  origin: string;
  year: number;
  silhouette: SilhouetteKey;
  hardwareType: HardwareKey;
  material: string;
  hardware: string;
  spec: string;
  condition: string;
  image: string;
  alt: string;
  description: string[];
  gallery: ProductPhoto[];
}

export interface CatalogFilterParams {
  maison?: MaisonKey | 'all';
  silhouette?: SilhouetteKey | 'all';
  hardware?: HardwareKey | 'all';
  featuredOnly?: boolean;
  sort?: CatalogSortKey;
  limit?: number;
  excludeId?: string;
}
