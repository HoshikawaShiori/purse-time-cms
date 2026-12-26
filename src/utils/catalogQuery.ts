import type { CatalogFilterParams, ProductRecord } from '../types/catalog';

export function normalizeSlug(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (!cleaned || cleaned === '/') return '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

/**
 * Mirrors backend product query filtering/sorting/limit when reading static JSON responses
 * (`VITE_API_STATIC_JSON=true`).
 * - Supports optional manual `selectedIds` selection mode.
 * - In dynamic `'curated'` sort, priority (`featured: true`) pieces automatically appear first.
 */
export function applyProductQuery(
  items: ProductRecord[],
  filters?: CatalogFilterParams
): ProductRecord[] {
  if (filters?.selectedIds && filters.selectedIds.length > 0) {
    const byId = new Map(items.map((p) => [p.id, p]));
    const picked = filters.selectedIds
      .map((id) => byId.get(id))
      .filter((p): p is ProductRecord => Boolean(p))
      .filter((item) => {
        if (filters.maison && filters.maison !== 'all' && item.maisonKey !== filters.maison) {
          return false;
        }
        if (filters.excludeId && item.id.toUpperCase() === filters.excludeId.toUpperCase()) {
          return false;
        }
        return true;
      });
    return typeof filters.limit === 'number' && filters.limit > 0
      ? picked.slice(0, filters.limit)
      : picked;
  }

  const filtered = items.filter((item) => {
    if (filters?.featuredOnly && !item.featured) return false;
    if (
      filters?.maison &&
      filters.maison !== 'all' &&
      item.maisonKey.toLowerCase() !== filters.maison.toLowerCase()
    ) {
      return false;
    }
    if (
      filters?.silhouette &&
      filters.silhouette !== 'all' &&
      item.silhouette.toLowerCase() !== filters.silhouette.toLowerCase()
    ) {
      return false;
    }
    if (
      filters?.hardware &&
      filters.hardware !== 'all' &&
      item.hardwareType.toLowerCase() !== filters.hardware.toLowerCase()
    ) {
      return false;
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const haystack = `${item.title} ${item.fullName} ${item.maison} ${item.material} ${item.spec} ${item.condition} ${item.origin}`.toLowerCase();
      if (!haystack.includes(q)) return false;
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
        return b.year - a.year || Number(b.featured) - Number(a.featured) || a.order - b.order;
      case 'year-asc':
        return a.year - b.year || Number(b.featured) - Number(a.featured) || a.order - b.order;
      case 'maison-asc':
        return a.maison.localeCompare(b.maison) || a.title.localeCompare(b.title);
      case 'title-asc':
        return a.title.localeCompare(b.title);
      default:
        /* Curated order: priority (`featured: true`) pieces lead dynamically, then by `order` */
        return Number(b.featured) - Number(a.featured) || a.order - b.order;
    }
  });

  if (typeof filters?.limit === 'number' && filters.limit > 0) {
    return sorted.slice(0, filters.limit);
  }
  return sorted;
}
