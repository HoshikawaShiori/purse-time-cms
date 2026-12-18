import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import type {
  CatalogSortKey,
  HardwareKey,
  MaisonKey,
  SilhouetteKey,
} from '../../../types/catalog';
import type { CatalogGalleryContent, CatalogGallerySettings } from '../../../types/cms';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

const MAISON_CHIPS: Array<{ key: MaisonKey | 'all'; label: string }> = [
  { key: 'all', label: 'All maisons' },
  { key: 'hermes', label: 'Hermès' },
  { key: 'chanel', label: 'Chanel' },
  { key: 'bottega', label: 'Bottega Veneta' },
  { key: 'loewe', label: 'Loewe' },
];

const MAISON_LABELS: Record<MaisonKey, string> = {
  hermes: 'Hermès',
  chanel: 'Chanel',
  bottega: 'Bottega Veneta',
  loewe: 'Loewe',
};

const VALID_MAISONS = new Set<string>(['hermes', 'chanel', 'bottega', 'loewe']);
const VALID_SILHOUETTES = new Set<string>(['top-handle', 'flap', 'crossbody']);
const VALID_HARDWARE = new Set<string>(['gold', 'palladium', 'chain']);

/**
 * Dynamic CMS product grid/gallery element.
 * Pulls products dynamically from `catalogService.listProducts()` with URL-synced
 * filter & sort parameters plus optional CMS `settings.dataSource` defaults.
 */
export const CatalogGallerySection: React.FC<
  SectionComponentProps<CatalogGalleryContent, CatalogGallerySettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts, openInquiry } = useShowroom();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sort, setSort] = useState<CatalogSortKey>(settings?.dataSource?.sort ?? 'curated');

  const rawMaison = (searchParams.get('maison') || '').toLowerCase();
  const rawSilhouette = (searchParams.get('silhouette') || '').toLowerCase();
  const rawHardware = (searchParams.get('hardware') || '').toLowerCase();

  const maison: MaisonKey | 'all' = VALID_MAISONS.has(rawMaison)
    ? (rawMaison as MaisonKey)
    : (settings?.dataSource?.maison ?? 'all');
  const silhouette: SilhouetteKey | 'all' = VALID_SILHOUETTES.has(rawSilhouette)
    ? (rawSilhouette as SilhouetteKey)
    : (settings?.dataSource?.silhouette ?? 'all');
  const hardware: HardwareKey | 'all' = VALID_HARDWARE.has(rawHardware)
    ? (rawHardware as HardwareKey)
    : (settings?.dataSource?.hardware ?? 'all');

  const enableFilters = settings?.enableFilters ?? true;
  const enableSort = settings?.enableSort ?? true;

  const { items, loading, error, refetch } = useProductsQuery(
    {
      maison,
      silhouette,
      hardware,
      featuredOnly: settings?.dataSource?.featuredOnly,
      sort,
      limit: settings?.dataSource?.limit,
    },
    ssrProducts
  );

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const resetAll = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
    setSort(settings?.dataSource?.sort ?? 'curated');
  };

  const isFiltered =
    maison !== 'all' || silhouette !== 'all' || hardware !== 'all' || sort !== 'curated';
  const maisonPrefix = maison === 'all' ? '' : `${MAISON_LABELS[maison]} `;
  const countText =
    items.length === 1
      ? `Showing 1 ${maisonPrefix}piece`
      : `Showing ${items.length} ${maisonPrefix}pieces`;

  const headingId = `${instanceId}-title`;
  const selectClass =
    'h-11 w-full min-w-44 cursor-pointer rounded-none border border-control bg-surface px-3 py-2 text-sm leading-normal font-normal text-ink transition-colors duration-150 ease-showroom hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose md:w-auto';

  return (
    <section
      id={settings?.anchorId}
      aria-labelledby={headingId}
      className="pt-[calc(var(--nav-h)+40px)] pb-20 md:pt-[calc(var(--nav-h)+64px)] md:pb-24 lg:pb-32"
    >
      <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="mb-8 max-w-[44rem] md:mb-12">
          <h1
            id={headingId}
            className="font-script text-[clamp(3.25rem,2.4rem+3vw,5.25rem)] leading-[1.04] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title} />
          </h1>
          {content.lead && <p className="mt-4 max-w-[50ch] text-base text-ink-2">{content.lead}</p>}
        </div>

        {(enableFilters || enableSort) && (
          <div
            aria-label="Filter and sort handbags"
            className="flex flex-col items-stretch justify-between gap-6 border-y border-hairline py-6 md:flex-row md:flex-wrap md:items-end md:gap-8"
          >
            {enableFilters && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by maison">
                {MAISON_CHIPS.map((chip) => {
                  const active = maison === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateParam('maison', chip.key)}
                      className={`min-h-11 cursor-pointer border px-4 text-sm font-medium transition-colors duration-150 ease-showroom ${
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
            )}

            <div className="grid grid-cols-1 gap-3 md:flex md:flex-wrap md:gap-4">
              {enableFilters && (
                <>
                  <div className="grid gap-1.5">
                    <label
                      htmlFor="filterSilhouette"
                      className="text-xs font-medium tracking-[0.01em] text-ink-3"
                    >
                      Silhouette
                    </label>
                    <select
                      id="filterSilhouette"
                      name="silhouette"
                      value={silhouette}
                      onChange={(e) => updateParam('silhouette', e.target.value)}
                      className={selectClass}
                    >
                      <option value="all">All silhouettes</option>
                      <option value="top-handle">Top handle</option>
                      <option value="flap">Flap</option>
                      <option value="crossbody">Camera &amp; crossbody</option>
                    </select>
                  </div>

                  <div className="grid gap-1.5">
                    <label
                      htmlFor="filterHardware"
                      className="text-xs font-medium tracking-[0.01em] text-ink-3"
                    >
                      Hardware
                    </label>
                    <select
                      id="filterHardware"
                      name="hardware"
                      value={hardware}
                      onChange={(e) => updateParam('hardware', e.target.value)}
                      className={selectClass}
                    >
                      <option value="all">All hardware</option>
                      <option value="gold">Gold</option>
                      <option value="palladium">Palladium</option>
                      <option value="chain">Chain</option>
                    </select>
                  </div>
                </>
              )}

              {enableSort && (
                <div className="grid gap-1.5">
                  <label
                    htmlFor="sortPieces"
                    className="text-xs font-medium tracking-[0.01em] text-ink-3"
                  >
                    Sort by
                  </label>
                  <select
                    id="sortPieces"
                    name="sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as CatalogSortKey)}
                    className={selectClass}
                  >
                    <option value="curated">Curated order</option>
                    <option value="year-desc">Newest year</option>
                    <option value="year-asc">Earliest year</option>
                    <option value="maison-asc">Maison (A–Z)</option>
                    <option value="title-asc">Title (A–Z)</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 mb-8 flex min-h-11 items-center justify-between gap-4">
          <p id="resultsCount" aria-live="polite" className="text-sm text-ink-2">
            {loading && items.length === 0 ? 'Loading pieces…' : countText}
          </p>
          {isFiltered && (
            <button
              type="button"
              id="resetFilters"
              onClick={resetAll}
              className="min-h-11 cursor-pointer text-sm font-medium text-accent-ink underline decoration-gold decoration-[1px] underline-offset-[5px] hover:text-heading"
            >
              Reset filters
            </button>
          )}
        </div>

        {error ? (
          <div className="border border-hairline bg-subtle px-8 py-12 text-center" role="alert">
            <h2 className="font-script text-4xl font-normal text-heading">Unable to load collection</h2>
            <p className="mx-auto mt-3 mb-8 max-w-[42ch] text-ink-2">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink hover:bg-btn-hover"
            >
              Try again
            </button>
          </div>
        ) : items.length > 0 ? (
          <ul
            id="catalogGrid"
            role="list"
            className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3"
          >
            {items.map((item) => (
              <li key={item.id} className="flex flex-col">
                <SmartLink
                  href={`/product/${encodeURIComponent(item.slug)}`}
                  className="group block"
                >
                  <div className="mb-4 border border-hairline bg-surface p-2 transition-colors duration-150 ease-showroom group-hover:border-gold">
                    <div className="aspect-[4/5] overflow-hidden bg-raised">
                      <img
                        src={item.image}
                        alt={item.alt}
                        width={900}
                        height={1125}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                  <h2 className="font-serif text-xl leading-[1.3] font-medium text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink">
                    {item.title}
                  </h2>
                </SmartLink>
                <p className="mt-1 text-sm text-ink-2">
                  {item.maison} · {item.origin}
                </p>
                <p className="text-sm text-ink-3">{item.spec}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-4">
                  <button
                    type="button"
                    onClick={() => openInquiry(item)}
                    className="min-h-11 cursor-pointer border border-control px-4 text-sm font-medium text-heading transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white active:scale-[0.98]"
                  >
                    Inquire
                  </button>
                  <SmartLink
                    href={`/product/${encodeURIComponent(item.slug)}`}
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-2 underline decoration-gold decoration-[1px] underline-offset-[5px] transition-colors duration-150 hover:text-accent-ink"
                  >
                    View details
                  </SmartLink>
                </div>
              </li>
            ))}
          </ul>
        ) : !loading ? (
          <div id="catalogEmpty" className="border border-hairline bg-subtle px-8 py-16 text-center">
            <h2 className="font-script text-4xl font-normal text-heading">
              {content.emptyTitle || 'No pieces match these filters'}
            </h2>
            <p className="mx-auto mt-3 mb-8 max-w-[42ch] text-ink-2">
              {content.emptyCopy ||
                'Try broadening your maison, silhouette, or hardware selection to view available pieces.'}
            </p>
            <button
              type="button"
              id="emptyReset"
              onClick={resetAll}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              {content.emptyResetLabel || 'Show all pieces'}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
};
