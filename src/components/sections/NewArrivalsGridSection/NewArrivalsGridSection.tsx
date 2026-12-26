import React, { useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { usePageDynamicData } from '../../../context/PageDynamicDataContext';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import type { CtaActionSettings, ProductDataSourceConfig } from '../../../types/cms';
import { buildProductsGraphqlRequest } from '../../../utils/graphqlVariables';
import { isAdminPreviewPath } from '../../../utils/queryVariables';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { MediaImg } from '../../common/MediaImg';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface NewArrivalsGridContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

interface NewArrivalsGridSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  columns?: 2 | 3 | 4;
  showBrandTabs?: boolean;
  limit?: number;
  dataSource?: ProductDataSourceConfig;
}

/**
 * Dynamic editorial bag showcase grid pulling live products from the showroom catalog,
 * with optional instant brand filter tabs and contextual per-bag inquiry buttons.
 */
export const NewArrivalsGridSection: React.FC<
  SectionComponentProps<NewArrivalsGridContent, NewArrivalsGridSettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts, openInquiry } = useShowroom();
  const pageDynamic = usePageDynamicData();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [activeBrand, setActiveBrand] = useState<string>('all');
  const ds = settings?.dataSource;
  const isManual = ds?.selectionMode === 'manual' && (ds.selectedIds?.length ?? 0) > 0;

  const effectiveFilters = useMemo(
    () => ({
      maison: activeBrand !== 'all' ? activeBrand : ds?.maison,
      silhouette: ds?.silhouette,
      hardware: ds?.hardware,
      search: ds?.search,
      featuredOnly: !isManual ? ds?.featuredOnly : undefined,
      selectedIds: isManual ? ds?.selectedIds : undefined,
      sort: ds?.sort ?? ('year-desc' as const),
      limit: ds?.limit ?? settings?.limit ?? 4,
    }),
    [
      activeBrand,
      ds?.maison,
      ds?.silhouette,
      ds?.hardware,
      ds?.search,
      ds?.featuredOnly,
      ds?.selectedIds,
      ds?.sort,
      ds?.limit,
      isManual,
      settings?.limit,
    ]
  );

  const graphqlPayload = useMemo(
    () =>
      buildProductsGraphqlRequest(
        ds,
        {
          routeSlug: pageDynamic.slugParam,
          searchParams: isAdminPreviewPath(location.pathname) ? null : searchParams,
          filters: effectiveFilters,
        },
        false
      ) ?? undefined,
    [ds, pageDynamic.slugParam, location.pathname, searchParams, effectiveFilters]
  );

  const { items: rawItems } = useProductsQuery(
    { ...effectiveFilters, graphql: graphqlPayload },
    ssrProducts
  );

  const { items: allForTabs } = useProductsQuery({ sort: 'curated' }, ssrProducts);
  const brandOptions = useMemo(() => {
    const map = new Map<string, string>();
    allForTabs.forEach((p) => {
      if (!map.has(p.maisonKey)) map.set(p.maisonKey, p.maison);
    });
    return Array.from(map.entries());
  }, [allForTabs]);

  const headingId = `${instanceId}-title`;
  const gridCols =
    settings?.columns === 2
      ? 'sm:grid-cols-2'
      : settings?.columns === 3
        ? 'sm:grid-cols-2 lg:grid-cols-3'
        : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section
      id={settings?.anchorId || 'arrivals'}
      aria-labelledby={headingId}
      className="pt-arrivals pt-section border-t border-hairline bg-bg py-20 md:py-28"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 md:mb-10 md:flex-row md:items-end">
          <div>
            <h2
              id={headingId}
              className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.06] font-normal text-heading text-balance"
            >
              <BrandHeadingText text={content.title || 'Latest handbags'} />
            </h2>
            {content.lead && (
              <p className="pt-prose mt-2 max-w-[48ch] text-base text-ink-2">{content.lead}</p>
            )}
          </div>
          {content.ctaLabel && (
            <ActionTrigger
              action={settings?.ctaAction ?? 'navigate'}
              href={content.ctaHref || '/gallery'}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId}
              className="pt-cta group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] hover:text-accent-ink hover:decoration-current"
            >
              <span>{content.ctaLabel}</span>
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </ActionTrigger>
          )}
        </div>

        {settings?.showBrandTabs && brandOptions.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2 border-b border-hairline pb-4">
            <button
              type="button"
              onClick={() => setActiveBrand('all')}
              className={`min-h-9 cursor-pointer border px-3.5 font-sans text-xs font-medium transition-colors ${
                activeBrand === 'all'
                  ? 'border-btn bg-btn text-btn-ink'
                  : 'border-control bg-transparent text-ink hover:border-gold'
              }`}
            >
              All brands
            </button>
            {brandOptions.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveBrand(key)}
                className={`min-h-9 cursor-pointer border px-3.5 font-sans text-xs font-medium transition-colors ${
                  activeBrand === key
                    ? 'border-btn bg-btn text-btn-ink'
                    : 'border-control bg-transparent text-ink hover:border-gold'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className={`pt-grid grid grid-cols-1 gap-x-6 gap-y-10 ${gridCols}`}>
          {rawItems.map((piece) => (
            <article key={piece.id} className="pt-card flex flex-col">
              <SmartLink href={`/product/${piece.slug}`} className="group block">
                <div className="aspect-[4/5] overflow-hidden border border-hairline bg-surface p-2 transition-colors duration-150 group-hover:border-gold">
                  <MediaImg
                    src={piece.image}
                    alt={piece.alt || piece.fullName}
                    width={900}
                    height={1125}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-showroom group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3.5 font-sans text-xs font-medium text-gold-ink">
                  {piece.maison} · {piece.year}
                </p>
                <h3 className="mt-1 font-serif text-xl font-medium text-heading transition-colors group-hover:text-accent-ink">
                  {piece.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-ink-2">{piece.spec}</p>
              </SmartLink>

              <div className="mt-auto flex items-center gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => openInquiry(piece)}
                  className="pt-cta inline-flex min-h-9 cursor-pointer items-center border border-control px-3.5 font-sans text-xs font-medium text-heading transition-colors hover:border-rose hover:bg-rose-deep hover:text-white"
                >
                  Inquire
                </button>
                <SmartLink
                  href={`/product/${piece.slug}`}
                  className="font-sans text-xs font-medium text-ink-2 underline decoration-gold/70 underline-offset-4 hover:text-heading"
                >
                  Details
                </SmartLink>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
