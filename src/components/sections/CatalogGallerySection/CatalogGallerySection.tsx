import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { usePageDynamicData } from '../../../context/PageDynamicDataContext';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import { trackProductSelect } from '../../../services/analytics/tracker';
import type {
  CatalogSortKey,
  HardwareKey,
  MaisonKey,
  SilhouetteKey,
} from '../../../types/catalog';
import type { CatalogGalleryContent, CatalogGallerySettings } from '../../../types/cms';
import { buildProductsGraphqlRequest } from '../../../utils/graphqlVariables';
import {
  isAdminPreviewPath,
  readQueryVariablesFromUrl,
  resolveQueryVariableNames,
} from '../../../utils/queryVariables';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { PaginationBar } from '../../common/PaginationBar';
import { RichProse } from '../../common/RichProse';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

const DEFAULT_SILHOUETTE_LABELS: Record<string, string> = {
  'top-handle': 'Top handle',
  flap: 'Flap',
  crossbody: 'Camera & crossbody',
};

const DEFAULT_HARDWARE_LABELS: Record<string, string> = {
  gold: 'Gold',
  palladium: 'Palladium',
  chain: 'Chain',
};

function formatOptionLabel(key: string, map: Record<string, string>): string {
  if (map[key]) return map[key];
  return key
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

/**
 * Dynamic CMS product grid/gallery element.
 * Supports dynamic priority pull or manual selection, customizable URL Query Variables,
 * live filtering, sorting, and sharp-edged editorial pagination.
 */
export const CatalogGallerySection: React.FC<
  SectionComponentProps<CatalogGalleryContent, CatalogGallerySettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts, openInquiry } = useShowroom();
  const pageDynamic = usePageDynamicData();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionRef = useRef<HTMLElement | null>(null);

  const inAdminPreview = isAdminPreviewPath(location.pathname);
  const dataSource = settings?.dataSource;

  /* Query variable bindings default to enabled on CatalogGallerySection unless explicitly turned off */
  const qvNames = useMemo(
    () => resolveQueryVariableNames(dataSource?.queryVariables, true),
    [dataSource?.queryVariables]
  );

  const urlQuery = useMemo(
    () => (inAdminPreview ? {} : readQueryVariablesFromUrl(searchParams, qvNames)),
    [inAdminPreview, searchParams, qvNames]
  );

  const [localMaison, setLocalMaison] = useState<string | null>(null);
  const [localSilhouette, setLocalSilhouette] = useState<string | null>(null);
  const [localHardware, setLocalHardware] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState<string | null>(null);
  const [localSort, setLocalSort] = useState<CatalogSortKey | null>(null);
  const [localPage, setLocalPage] = useState<number>(1);

  const canSyncUrl = qvNames.enabled && qvNames.syncToUrl && !inAdminPreview;

  const maison: MaisonKey | 'all' =
    (canSyncUrl ? urlQuery.maison : localMaison) ||
    urlQuery.maison ||
    dataSource?.maison ||
    'all';
  const silhouette: SilhouetteKey | 'all' =
    (canSyncUrl ? urlQuery.silhouette : localSilhouette) ||
    urlQuery.silhouette ||
    dataSource?.silhouette ||
    'all';
  const hardware: HardwareKey | 'all' =
    (canSyncUrl ? urlQuery.hardware : localHardware) ||
    urlQuery.hardware ||
    dataSource?.hardware ||
    'all';
  const search: string =
    (canSyncUrl ? urlQuery.search : localSearch) ??
    urlQuery.search ??
    dataSource?.search ??
    '';
  const sort: CatalogSortKey =
    (canSyncUrl ? urlQuery.sort : localSort) ||
    urlQuery.sort ||
    dataSource?.sort ||
    'curated';

  const enableFilters = settings?.enableFilters ?? true;
  const enableSort = settings?.enableSort ?? true;
  const enablePagination =
    settings?.enablePagination ?? dataSource?.enablePagination ?? true;
  const pageSize = Math.max(
    1,
    Number(settings?.pageSize ?? dataSource?.pageSize ?? 6) || 6
  );

  const isManual =
    dataSource?.selectionMode === 'manual' && (dataSource.selectedIds?.length ?? 0) > 0;

  /* Unfiltered catalog list used to populate dynamic filter chips (including custom admin entries) */
  const { items: allCatalog } = useProductsQuery({ sort: 'curated' }, ssrProducts);

  const maisonChips = useMemo(() => {
    const map = new Map<string, string>();
    allCatalog.forEach((p) => {
      if (!map.has(p.maisonKey)) map.set(p.maisonKey, p.maison);
    });
    return [
      { key: 'all', label: 'All brands' },
      ...Array.from(map.entries()).map(([key, label]) => ({ key, label })),
    ];
  }, [allCatalog]);

  const silhouetteOptions = useMemo(() => {
    const set = new Set<string>(['top-handle', 'flap', 'crossbody']);
    allCatalog.forEach((p) => {
      if (p.silhouette) set.add(p.silhouette);
    });
    return Array.from(set);
  }, [allCatalog]);

  const hardwareOptions = useMemo(() => {
    const set = new Set<string>(['gold', 'palladium', 'chain']);
    allCatalog.forEach((p) => {
      if (p.hardwareType) set.add(p.hardwareType);
    });
    return Array.from(set);
  }, [allCatalog]);

  const effectiveFeaturedOnly =
    urlQuery.featuredOnly !== undefined ? urlQuery.featuredOnly : dataSource?.featuredOnly;
  const effectiveLimit = urlQuery.limit ?? dataSource?.limit;

  const effectiveFilters = useMemo(
    () => ({
      maison,
      silhouette,
      hardware,
      search,
      featuredOnly: isManual ? undefined : effectiveFeaturedOnly,
      selectedIds: isManual ? dataSource?.selectedIds : undefined,
      sort,
      limit: effectiveLimit,
    }),
    [
      maison,
      silhouette,
      hardware,
      search,
      isManual,
      effectiveFeaturedOnly,
      dataSource?.selectedIds,
      sort,
      effectiveLimit,
    ]
  );

  const graphqlPayload = useMemo(
    () =>
      buildProductsGraphqlRequest(
        dataSource,
        {
          routeSlug: pageDynamic.slugParam,
          searchParams: inAdminPreview ? null : searchParams,
          includePaginationVars: false,
          filters: effectiveFilters,
        },
        true
      ) ?? undefined,
    [dataSource, pageDynamic.slugParam, inAdminPreview, searchParams, effectiveFilters]
  );

  const { items, loading, error, refetch } = useProductsQuery(
    { ...effectiveFilters, graphql: graphqlPayload },
    ssrProducts
  );

  const totalPages = enablePagination ? Math.max(1, Math.ceil(items.length / pageSize)) : 1;
  const requestedPage = canSyncUrl ? (urlQuery.page ?? localPage) : localPage;
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);

  useEffect(() => {
    if (localPage > totalPages) {
      setLocalPage(1);
    }
  }, [localPage, totalPages]);

  const displayedItems = useMemo(() => {
    if (!enablePagination) return items;
    const start = (currentPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [enablePagination, items, currentPage, pageSize]);

  const writeUrlUpdates = (updates: Record<string, string | null>) => {
    if (!canSyncUrl) return;
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!k) return;
      if (v === null || v === '' || v === 'all') next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const setFilterValue = (
    field: 'maison' | 'silhouette' | 'hardware' | 'sort' | 'search',
    value: string
  ) => {
    setLocalPage(1);
    if (field === 'maison') {
      setLocalMaison(value);
      writeUrlUpdates({
        ...(qvNames.maison ? { [qvNames.maison]: value === 'all' ? null : value } : {}),
        ...(qvNames.page ? { [qvNames.page]: null } : {}),
      });
    } else if (field === 'silhouette') {
      setLocalSilhouette(value);
      writeUrlUpdates({
        ...(qvNames.silhouette ? { [qvNames.silhouette]: value === 'all' ? null : value } : {}),
        ...(qvNames.page ? { [qvNames.page]: null } : {}),
      });
    } else if (field === 'hardware') {
      setLocalHardware(value);
      writeUrlUpdates({
        ...(qvNames.hardware ? { [qvNames.hardware]: value === 'all' ? null : value } : {}),
        ...(qvNames.page ? { [qvNames.page]: null } : {}),
      });
    } else if (field === 'sort') {
      setLocalSort(value as CatalogSortKey);
      writeUrlUpdates({
        ...(qvNames.sort
          ? { [qvNames.sort]: value === (dataSource?.sort ?? 'curated') ? null : value }
          : {}),
        ...(qvNames.page ? { [qvNames.page]: null } : {}),
      });
    } else if (field === 'search') {
      setLocalSearch(value);
      writeUrlUpdates({
        ...(qvNames.search ? { [qvNames.search]: value.trim() ? value : null } : {}),
        ...(qvNames.page ? { [qvNames.page]: null } : {}),
      });
    }
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setLocalPage(clamped);
    if (qvNames.page) {
      writeUrlUpdates({ [qvNames.page]: clamped <= 1 ? null : String(clamped) });
    }
    if (!inAdminPreview && sectionRef.current && typeof window !== 'undefined') {
      const top = sectionRef.current.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const resetAll = () => {
    setLocalMaison(null);
    setLocalSilhouette(null);
    setLocalHardware(null);
    setLocalSearch(null);
    setLocalSort(null);
    setLocalPage(1);
    if (canSyncUrl) {
      const next = new URLSearchParams(searchParams);
      [
        qvNames.maison,
        qvNames.silhouette,
        qvNames.hardware,
        qvNames.sort,
        qvNames.search,
        qvNames.page,
      ].forEach((param) => {
        if (param) next.delete(param);
      });
      setSearchParams(next, { replace: true });
    }
  };

  const defaultSort = dataSource?.sort ?? 'curated';
  const isFiltered =
    maison !== (dataSource?.maison || 'all') ||
    silhouette !== (dataSource?.silhouette || 'all') ||
    hardware !== (dataSource?.hardware || 'all') ||
    search.trim() !== (dataSource?.search || '') ||
    sort !== defaultSort;

  const activeMaisonLabel = maisonChips.find((c) => c.key === maison)?.label ?? maison;
  const maisonPrefix = maison === 'all' ? '' : `${activeMaisonLabel} `;
  const startIdx = (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(items.length, currentPage * pageSize);

  const countText =
    items.length === 0
      ? `Showing 0 ${maisonPrefix}bags`
      : enablePagination && totalPages > 1
        ? `Showing ${startIdx}–${endIdx} of ${items.length} ${maisonPrefix}bags`
        : items.length === 1
          ? `Showing 1 ${maisonPrefix}bag`
          : `Showing ${items.length} ${maisonPrefix}bags`;

  const headingId = `${instanceId}-title`;
  const selectClass =
    'pt-select h-11 w-full min-w-44 cursor-pointer rounded-none border border-control bg-surface px-3 py-2 text-sm leading-normal font-normal text-ink transition-colors duration-150 ease-showroom hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose md:w-auto';

  return (
    <section
      ref={sectionRef}
      id={settings?.anchorId}
      aria-labelledby={headingId}
      className="pt-gallery pt-section pt-[calc(var(--nav-h)+40px)] pb-20 md:pt-[calc(var(--nav-h)+64px)] md:pb-24 lg:pb-32"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="pt-header mb-8 max-w-[44rem] md:mb-12">
          <h1
            id={headingId}
            className="pt-title font-script text-[clamp(3.25rem,2.4rem+3vw,5.25rem)] leading-[1.04] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title} />
          </h1>
          {content.lead && (
            <RichProse value={content.lead} className="pt-prose mt-4 max-w-[50ch] text-base text-ink-2" />
          )}
        </div>

        {(enableFilters || enableSort) && (
          <div
            aria-label="Search, filter, and sort handbags"
            className="pt-filter-bar grid gap-5 border-y border-hairline py-6"
          >
            {enableFilters && (
              <div className="flex flex-col items-stretch justify-between gap-4 md:flex-row md:items-center">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by brand">
                  {maisonChips.map((chip) => {
                    const active = maison === chip.key;
                    return (
                      <button
                        key={chip.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilterValue('maison', chip.key)}
                        className={`pt-filter-chip min-h-11 cursor-pointer border px-4 text-sm font-medium transition-colors duration-150 ease-showroom ${
                          active
                            ? 'border-btn bg-btn text-btn-ink'
                            : 'border-control bg-transparent text-ink hover:border-gold hover:bg-raised'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>

                <div className="w-full md:w-72">
                  <label htmlFor={`${instanceId}-search`} className="sr-only">
                    Search bags
                  </label>
                  <input
                    id={`${instanceId}-search`}
                    type="search"
                    value={search}
                    onChange={(e) => setFilterValue('search', e.target.value)}
                    placeholder="Search bags by name, color, or material…"
                    className="h-11 w-full rounded-none border border-control bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3 transition-colors duration-150 ease-showroom hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:flex md:flex-wrap md:gap-4">
              {enableFilters && (
                <>
                  <div className="grid gap-1.5">
                    <label
                      htmlFor={`${instanceId}-silhouette`}
                      className="text-xs font-medium tracking-[0.01em] text-ink-3"
                    >
                      Bag style
                    </label>
                    <select
                      id={`${instanceId}-silhouette`}
                      name="silhouette"
                      value={silhouette}
                      onChange={(e) => setFilterValue('silhouette', e.target.value)}
                      className={selectClass}
                    >
                      <option value="all">All styles</option>
                      {silhouetteOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {formatOptionLabel(opt, DEFAULT_SILHOUETTE_LABELS)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-1.5">
                    <label
                      htmlFor={`${instanceId}-hardware`}
                      className="text-xs font-medium tracking-[0.01em] text-ink-3"
                    >
                      Hardware
                    </label>
                    <select
                      id={`${instanceId}-hardware`}
                      name="hardware"
                      value={hardware}
                      onChange={(e) => setFilterValue('hardware', e.target.value)}
                      className={selectClass}
                    >
                      <option value="all">All hardware</option>
                      {hardwareOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {formatOptionLabel(opt, DEFAULT_HARDWARE_LABELS)}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {enableSort && (
                <div className="grid gap-1.5">
                  <label
                    htmlFor={`${instanceId}-sort`}
                    className="text-xs font-medium tracking-[0.01em] text-ink-3"
                  >
                    Sort by
                  </label>
                  <select
                    id={`${instanceId}-sort`}
                    name="sort"
                    value={sort}
                    onChange={(e) => setFilterValue('sort', e.target.value)}
                    className={selectClass}
                  >
                    <option value="curated">Featured first</option>
                    <option value="year-desc">Newest first</option>
                    <option value="year-asc">Oldest first</option>
                    <option value="maison-asc">Brand (A–Z)</option>
                    <option value="title-asc">Name (A–Z)</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 mb-8 flex min-h-11 items-center justify-between gap-4">
          <p id={`${instanceId}-count`} aria-live="polite" className="pt-result-count text-sm text-ink-2">
            {loading && items.length === 0 ? 'Loading handbags…' : countText}
          </p>
          {isFiltered && (
            <button
              type="button"
              id={`${instanceId}-reset`}
              onClick={resetAll}
              className="pt-reset-btn min-h-11 cursor-pointer text-sm font-medium text-accent-ink underline decoration-gold decoration-[1px] underline-offset-[5px] hover:text-heading"
            >
              Reset filters
            </button>
          )}
        </div>

        {error ? (
          <div className="border border-hairline bg-subtle px-8 py-12 text-center" role="alert">
            <h2 className="font-script text-4xl font-normal text-heading">Could not load handbags</h2>
            <p className="mx-auto mt-3 mb-8 max-w-[42ch] text-ink-2">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink hover:bg-btn-hover"
            >
              Try again
            </button>
          </div>
        ) : displayedItems.length > 0 ? (
          <>
            <ul
              id={`${instanceId}-grid`}
              role="list"
              className="pt-grid grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3"
            >
              {displayedItems.map((item, idx) => (
                <li key={item.id} className="pt-card flex flex-col">
                  <SmartLink
                    href={`/product/${encodeURIComponent(item.slug)}`}
                    onClick={() => trackProductSelect(item, 'Catalog Gallery', idx)}
                    className="group block"
                  >
                    <div className="pt-card-media mb-4 border border-hairline bg-surface p-2 transition-colors duration-150 ease-showroom group-hover:border-gold">
                      <div className="aspect-[4/5] overflow-hidden bg-raised">
                        <MediaImg
                          src={item.image}
                          alt={item.alt}
                          width={900}
                          height={1125}
                          loading="lazy"
                          decoding="async"
                          className="pt-card-img h-full w-full object-cover transition-transform duration-300 ease-showroom group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                    <h2 className="pt-card-title font-serif text-xl leading-[1.3] font-medium text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink">
                      {item.title}
                    </h2>
                  </SmartLink>
                  <p className="pt-card-meta mt-1 text-sm text-ink-2">
                    {item.maison} · {item.origin}
                  </p>
                  <p className="pt-card-spec text-sm text-ink-3">{item.spec}</p>
                  <div className="pt-card-actions mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-4">
                    <button
                      type="button"
                      onClick={() => openInquiry(item)}
                      className="pt-cta min-h-11 cursor-pointer border border-control px-4 text-sm font-medium text-heading transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white active:scale-[0.98]"
                    >
                      Ask about this bag
                    </button>
                    <SmartLink
                      href={`/product/${encodeURIComponent(item.slug)}`}
                      className="pt-card-link inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-2 underline decoration-gold decoration-[1px] underline-offset-[5px] transition-colors duration-150 hover:text-accent-ink"
                    >
                      View details
                    </SmartLink>
                  </div>
                </li>
              ))}
            </ul>

            {enablePagination && (
              <PaginationBar
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={items.length}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                itemLabel={`${maisonPrefix}bags`.trim()}
              />
            )}
          </>
        ) : !loading ? (
          <div id={`${instanceId}-empty`} className="pt-empty border border-hairline bg-subtle px-8 py-16 text-center">
            <h2 className="font-script text-4xl font-normal text-heading">
              {content.emptyTitle || 'No bags match these filters'}
            </h2>
            <RichProse
              value={
                content.emptyCopy ||
                'Try clearing your search or changing the brand, style, or hardware filters.'
              }
              className="mx-auto mt-3 mb-8 max-w-[42ch] text-ink-2"
            />
            <button
              type="button"
              id={`${instanceId}-empty-reset`}
              onClick={resetAll}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              {content.emptyResetLabel || 'Show all bags'}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
};
