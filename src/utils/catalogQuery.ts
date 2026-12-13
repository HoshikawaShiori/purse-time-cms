import type { CatalogFilterParams, ProductRecord } from '../types/catalog';

export function normalizeSlug(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (!cleaned || cleaned === '/') return '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

/**
 * Mirrors backend product query filtering/sorting/limit when reading static JSON responses
 * (`VITE_API_STATIC_JSON=true`). Bypassed when connected to a live REST API.
 */
export function applyProductQuery(
  items: ProductRecord[],
  filters?: CatalogFilterParams
): ProductRecord[] {
  const filtered = items.filter((item) => {
    if (filters?.featuredOnly && !item.featured) return false;
    if (filters?.maison && filters.maison !== 'all' && item.maisonKey !== filters.maison) return false;
    if (filters?.silhouette && filters.silhouette !== 'all' && item.silhouette !== filters.silhouette) {
      return false;
    }
    if (filters?.hardware && filters.hardware !== 'all' && item.hardwareType !== filters.hardware) {
      return false;
    }
    if (filters?.excludeId && item.id.toUpperCase() === filters.excludeId.toUpperCase()) {
      return false;
    }
    return true;
  });

  const sortKey = filters?.sort ?? 'curated';
  const sorted = [...filtered].sort((a, b) => {
    switch (sortKey) {
      case 'year-desc':
        return b.year - a.year || a.order - b.order;
      case 'year-asc':
        return a.year - b.year || a.order - b.order;
      case 'maison-asc':
        return a.maison.localeCompare(b.maison) || a.title.localeCompare(b.title);
      case 'title-asc':
        return a.title.localeCompare(b.title);
      default:
        return a.order - b.order;
    }
  });

  if (typeof filters?.limit === 'number' && filters.limit > 0) {
    return sorted.slice(0, filters.limit);
  }
  return sorted;
}
