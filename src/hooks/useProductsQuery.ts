import { useCallback, useEffect, useState } from 'react';
import { catalogService } from '../services/catalog/catalogService';
import type { CatalogFilterParams, ProductRecord } from '../types/catalog';
import { applyProductQuery } from '../utils/catalogQuery';
import { applyExtraGraphqlVariables } from '../utils/graphqlVariables';

interface ProductsQueryResult {
  items: ProductRecord[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Dynamic product query hook for CMS product-displaying elements (sliders, grids, galleries).
 * Queries `catalogService.listProducts(params)` (Axios -> `/products` or `/mock-api/products.json`).
 * Supports an optional SSR hydration seed so prerendered HTML hydrates with zero mismatch.
 */
export function useProductsQuery(
  params: CatalogFilterParams,
  ssrSeed?: ProductRecord[]
): ProductsQueryResult {
  const {
    maison,
    silhouette,
    hardware,
    search,
    featuredOnly,
    selectedIds,
    sort,
    limit,
    excludeId,
    graphql,
  } = params;
  const selectedKey = selectedIds?.join(',') ?? '';
  const graphqlKey = graphql ? JSON.stringify(graphql) : '';

  const [items, setItems] = useState<ProductRecord[]>(() =>
    ssrSeed && ssrSeed.length > 0
      ? applyExtraGraphqlVariables(applyProductQuery(ssrSeed, params), graphql?.variables)
      : []
  );
  const [loading, setLoading] = useState(!(ssrSeed && ssrSeed.length > 0));
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    catalogService
      .listProducts({
        maison,
        silhouette,
        hardware,
        search,
        featuredOnly,
        selectedIds: selectedKey ? selectedKey.split(',') : undefined,
        sort,
        limit,
        excludeId,
        graphql,
      })
      .then((data) => {
        if (!active) return;
        setItems(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maison, silhouette, hardware, search, featuredOnly, selectedKey, sort, limit, excludeId, graphqlKey, version]);

  return { items, loading, error, refetch };
}
