import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { usePageDynamicData } from '../../../context/PageDynamicDataContext';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import { trackProductSelect } from '../../../services/analytics/tracker';
import type { FeaturedCarouselContent, FeaturedCarouselSettings } from '../../../types/cms';
import { buildProductsGraphqlRequest } from '../../../utils/graphqlVariables';
import {
  isAdminPreviewPath,
  readQueryVariablesFromUrl,
  resolveQueryVariableNames,
} from '../../../utils/queryVariables';
import { ArrowLeftIcon, ArrowRightIcon } from '../../common/Icons';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

const MAISON_NAMES: Record<string, string> = {
  hermes: 'Hermès',
  chanel: 'Chanel',
  bottega: 'Bottega Veneta',
  loewe: 'Loewe',
};

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

/**
 * Dynamic CMS product slider element.
 * Pulls live product records from `catalogService.listProducts()` using its configured
 * `settings.dataSource` query plus optional interactive maison filter state.
 */
export const FeaturedCarouselSection: React.FC<
  SectionComponentProps<FeaturedCarouselContent, FeaturedCarouselSettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts, homeMaisonFilter, setHomeMaisonFilter, openInquiry } = useShowroom();
  const pageDynamic = usePageDynamicData();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLUListElement | null>(null);
  const [counterText, setCounterText] = useState('1–3 of 6');
  const [prevDisabled, setPrevDisabled] = useState(true);
  const [nextDisabled, setNextDisabled] = useState(false);

  const dataSource = settings?.dataSource;
  const qvNames = useMemo(
    () => resolveQueryVariableNames(dataSource?.queryVariables, false),
    [dataSource?.queryVariables]
  );
  const urlQuery = useMemo(
    () =>
      isAdminPreviewPath(location.pathname) ? {} : readQueryVariablesFromUrl(searchParams, qvNames),
    [location.pathname, searchParams, qvNames]
  );

  const isManual = dataSource?.selectionMode === 'manual' && (dataSource.selectedIds?.length ?? 0) > 0;
  /* Dynamic pull by default: priority (`featured`) pieces lead; `featuredOnly` only if explicitly enabled */
  const featuredOnly = urlQuery.featuredOnly ?? dataSource?.featuredOnly ?? false;
  const syncFilter = settings?.enableMaisonFilter ?? true;
  const activeMaison =
    urlQuery.maison ?? (syncFilter ? homeMaisonFilter : (dataSource?.maison ?? 'all'));

  const effectiveFilters = useMemo(
    () => ({
      featuredOnly: isManual ? undefined : featuredOnly,
      selectedIds: isManual ? dataSource?.selectedIds : undefined,
      maison: activeMaison,
      silhouette: urlQuery.silhouette ?? dataSource?.silhouette,
      hardware: urlQuery.hardware ?? dataSource?.hardware,
      search: urlQuery.search ?? dataSource?.search,
      sort: urlQuery.sort ?? dataSource?.sort ?? 'curated',
      limit: urlQuery.limit ?? dataSource?.limit ?? 6,
    }),
    [
      isManual,
      featuredOnly,
      dataSource?.selectedIds,
      dataSource?.silhouette,
      dataSource?.hardware,
      dataSource?.search,
      dataSource?.sort,
      dataSource?.limit,
      activeMaison,
      urlQuery.silhouette,
      urlQuery.hardware,
      urlQuery.search,
      urlQuery.sort,
      urlQuery.limit,
    ]
  );

  const graphqlPayload = useMemo(
    () =>
      buildProductsGraphqlRequest(
        dataSource,
        {
          routeSlug: pageDynamic.slugParam,
          searchParams: isAdminPreviewPath(location.pathname) ? null : searchParams,
          filters: effectiveFilters,
        },
        false
      ) ?? undefined,
    [dataSource, pageDynamic.slugParam, location.pathname, searchParams, effectiveFilters]
  );

  const { items, loading, error, refetch } = useProductsQuery(
    { ...effectiveFilters, graphql: graphqlPayload },
    ssrProducts
  );

  const updateCarousel = useCallback(() => {
    const carousel = carouselRef.current;
    const track = trackRef.current;
    if (!carousel || !track) return;

    const cards = Array.from(track.querySelectorAll<HTMLLIElement>('[data-carousel-item]'));
    const total = cards.length;
    if (total === 0) {
      setCounterText('0 of 0');
      setPrevDisabled(true);
      setNextDisabled(true);
      return;
    }

    const view = carousel.getBoundingClientRect();
    const inView = cards
      .map((el, i) => ({ i, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.left >= view.left - 2 && r.right <= view.right + 2)
      .map(({ i }) => i);

    let firstIdx = inView.length ? inView[0] : 0;
    let lastIdx = inView.length ? inView[inView.length - 1] : 0;
    if (!inView.length) {
      let best = Infinity;
      cards.forEach((el, i) => {
        const d = Math.abs(el.getBoundingClientRect().left - view.left);
        if (d < best) {
          best = d;
          firstIdx = lastIdx = i;
        }
      });
    }

    setCounterText(
      firstIdx === lastIdx ? `${firstIdx + 1} of ${total}` : `${firstIdx + 1}–${lastIdx + 1} of ${total}`
    );

    const maxScroll = carousel.scrollWidth - carousel.clientWidth;
    setPrevDisabled(carousel.scrollLeft <= 2);
    setNextDisabled(carousel.scrollLeft >= maxScroll - 2);
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (carousel) carousel.scrollTo({ left: 0, behavior: 'auto' });
    const id = requestAnimationFrame(updateCarousel);
    return () => cancelAnimationFrame(id);
  }, [items, updateCarousel]);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    let raf = 0;
    const onScrollOrResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateCarousel);
    };
    carousel.addEventListener('scroll', onScrollOrResize, { passive: true });
    carousel.addEventListener('scrollend', onScrollOrResize);
    window.addEventListener('resize', onScrollOrResize);
    updateCarousel();
    return () => {
      cancelAnimationFrame(raf);
      carousel.removeEventListener('scroll', onScrollOrResize);
      carousel.removeEventListener('scrollend', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [updateCarousel, items.length]);

  const scrollByStep = (dir: -1 | 1) => {
    const carousel = carouselRef.current;
    const track = trackRef.current;
    if (!carousel || !track) return;
    const first = track.querySelector<HTMLLIElement>('[data-carousel-item]');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = first ? first.getBoundingClientRect().width + gap : carousel.clientWidth;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    carousel.scrollBy({ left: dir * step, behavior: reduced ? 'auto' : 'smooth' });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== carouselRef.current) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollByStep(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollByStep(-1);
    }
  };

  const headingId = `${instanceId}-title`;
  const statusCopy =
    activeMaison === 'all'
      ? content.lead || 'Six handbags currently available to inquire about.'
      : `${NUMBER_WORDS[items.length] ?? items.length} ${MAISON_NAMES[activeMaison] ?? activeMaison} ${
          items.length === 1 ? 'bag' : 'bags'
        } currently available.`;

  return (
    <section
      id={settings?.anchorId || 'featured'}
      aria-labelledby={headingId}
      className="pt-carousel pt-section py-20 md:py-24 lg:py-32"
    >
      <div className="pt-header mx-auto mb-8 flex w-full max-w-[1304px] flex-col items-start justify-between gap-6 px-6 md:mb-12 md:flex-row md:items-end md:gap-8 md:px-8">
        <div>
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title} />
          </h2>
          <RichProse
            id={`${instanceId}-status`}
            aria-live="polite"
            value={statusCopy}
            className="pt-prose mt-4 max-w-[42ch] text-base text-ink-2"
          />
          {syncFilter && activeMaison !== 'all' && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="border border-gold/40 bg-subtle px-3 py-1.5 text-xs font-medium text-heading">
                Filtered by {MAISON_NAMES[activeMaison] ?? activeMaison}
              </span>
              <button
                type="button"
                id={`${instanceId}-reset`}
                onClick={() => {
                  setHomeMaisonFilter('all');
                  carouselRef.current?.focus({ preventScroll: true });
                }}
                className="pt-reset-btn min-h-11 cursor-pointer text-sm font-medium text-accent-ink underline decoration-gold decoration-[1px] underline-offset-[5px] hover:text-heading"
              >
                {content.resetLabel || 'Show all brands'}
              </button>
            </div>
          )}
        </div>

        <div className="pt-carousel-controls flex shrink-0 items-center gap-3">
          <button
            type="button"
            id={`${instanceId}-prev`}
            aria-label="Previous bags"
            aria-controls={`${instanceId}-track`}
            disabled={prevDisabled}
            onClick={() => scrollByStep(-1)}
            className="pt-carousel-btn inline-grid h-11 w-11 cursor-pointer place-items-center border border-control text-ink transition-colors duration-150 ease-showroom hover:border-gold hover:bg-raised disabled:cursor-default disabled:opacity-35"
          >
            <ArrowLeftIcon />
          </button>
          <span id={`${instanceId}-count`} aria-hidden="true" className="pt-carousel-count min-w-20 text-center text-sm text-ink-3">
            {counterText}
          </span>
          <button
            type="button"
            id={`${instanceId}-next`}
            aria-label="Next bags"
            aria-controls={`${instanceId}-track`}
            disabled={nextDisabled}
            onClick={() => scrollByStep(1)}
            className="pt-carousel-btn inline-grid h-11 w-11 cursor-pointer place-items-center border border-control text-ink transition-colors duration-150 ease-showroom hover:border-gold hover:bg-raised disabled:cursor-default disabled:opacity-35"
          >
            <ArrowRightIcon />
          </button>
        </div>
      </div>

      {error ? (
        <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8" role="alert">
          <div className="border border-hairline bg-subtle p-8">
            <p className="text-ink-2">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="mt-4 inline-flex min-h-11 cursor-pointer items-center bg-btn px-5 text-sm font-medium text-btn-ink hover:bg-btn-hover"
            >
              Retry
            </button>
          </div>
        </div>
      ) : loading && items.length === 0 ? (
        <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8" aria-busy="true">
          <p className="text-ink-2">Loading featured handbags…</p>
        </div>
      ) : (
        <div
          ref={carouselRef}
          id={`${instanceId}-carousel`}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured handbags, use arrow keys to scroll"
          onKeyDown={handleKeyDown}
          className="no-scrollbar snap-x snap-mandatory overflow-x-auto outline-offset-[-2px] [scroll-padding-inline:max(20px,calc((100%-1240px)/2))] md:[scroll-padding-inline:max(32px,calc((100%-1240px)/2))]"
        >
          <ul
            ref={trackRef}
            id={`${instanceId}-track`}
            role="list"
            className="pt-carousel-track flex w-max gap-4 px-[max(20px,calc((100%-1240px)/2))] pb-2 md:gap-8 md:px-[max(32px,calc((100%-1240px)/2))]"
          >
            {items.map((item, idx) => (
              <li
                key={item.id}
                data-carousel-item
                className="pt-card flex w-[min(300px,calc(100vw-72px))] snap-start flex-col md:w-[340px]"
              >
                <SmartLink
                  href={`/product/${encodeURIComponent(item.slug)}`}
                  onClick={() => trackProductSelect(item, 'Featured Carousel', idx)}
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
                  <h3 className="pt-card-title font-serif text-xl leading-[1.3] font-medium text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink">
                    {item.title}
                  </h3>
                </SmartLink>
                <p className="pt-card-meta mt-1 text-[0.9375rem] text-ink-2">
                  {item.maison} · {item.origin}
                </p>
                <p className="pt-card-spec text-sm text-ink-3">{item.spec}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <button
                    type="button"
                    onClick={() => openInquiry(item)}
                    className="pt-cta min-h-11 cursor-pointer border border-control px-4 text-sm font-medium text-heading transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white active:scale-[0.98]"
                  >
                    Ask about this bag
                  </button>
                  <SmartLink
                    href={`/product/${encodeURIComponent(item.slug)}`}
                    className="pt-card-link inline-flex min-h-11 items-center text-sm font-medium text-ink-2 underline decoration-gold decoration-[1px] underline-offset-[5px] transition-colors duration-150 hover:text-accent-ink"
                  >
                    View details
                  </SmartLink>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
