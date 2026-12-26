export type MaisonKey = 'hermes' | 'chanel' | 'bottega' | 'loewe' | (string & {});
export type SilhouetteKey = 'top-handle' | 'flap' | 'crossbody' | (string & {});
export type HardwareKey = 'gold' | 'palladium' | 'chain' | (string & {});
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
  /** Priority flag: prioritized pieces appear first in dynamic carousels & curated galleries */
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

export interface GraphqlQueryPayload {
  operationName: string;
  query: string;
  variables: Record<string, unknown>;
}

export interface CatalogFilterParams {
  maison?: MaisonKey | 'all';
  silhouette?: SilhouetteKey | 'all';
  hardware?: HardwareKey | 'all';
  search?: string;
  featuredOnly?: boolean;
  /** Optional explicit list of product IDs when a section uses manual selection mode */
  selectedIds?: string[];
  sort?: CatalogSortKey;
  limit?: number;
  excludeId?: string;
  /** Optional GraphQL query + variables payload ready for POST /graphql backends */
  graphql?: GraphqlQueryPayload;
}
