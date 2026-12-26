import React, { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { usePageDynamicData } from '../../../context/PageDynamicDataContext';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import type { SingleProductDataSourceConfig } from '../../../types/cms';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface SpotlightPieceContent extends Record<string, unknown> {
  heading?: string;
  summaryOverride?: string;
  inquireLabel?: string;
  detailsLabel?: string;
}

interface SpotlightPieceSettings extends Record<string, unknown> {
  anchorId?: string;
  imagePosition?: 'left' | 'right';
  productId?: string;
  singleProductSource?: SingleProductDataSourceConfig;
}

/**
 * Dynamic single-bag spotlight section pulling live handbag details, photos,
 * condition notes, and contextual inquiry action from either:
 * - A specific chosen handbag (`singleProductSource.lookupMode === 'specific'`), OR
 * - The active dynamic page `:slug` (e.g. `/testpage/:slug`) or URL query parameter
 *   (`singleProductSource.lookupMode === 'query_or_route'`).
 */
export const SpotlightPieceSection: React.FC<
  SectionComponentProps<SpotlightPieceContent, SpotlightPieceSettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts, openInquiry } = useShowroom();
  const pageDynamic = usePageDynamicData();
  const { slug: routeParamSlug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const { items: products } = useProductsQuery({ sort: 'curated' }, ssrProducts);
  const headingId = `${instanceId}-title`;
  const imageRight = settings?.imagePosition === 'right';

  const source = settings?.singleProductSource;
  const lookupMode =
    source?.lookupMode ?? (pageDynamic.isDynamicPage && !settings?.productId ? 'query_or_route' : 'specific');

  const piece = useMemo(() => {
    if (lookupMode === 'query_or_route') {
      if (pageDynamic.product) return pageDynamic.product;
      const queryKey = (source?.queryParam || 'piece').trim();
      const dynamicKey = (
        pageDynamic.slugParam ||
        (queryKey ? searchParams.get(queryKey) : null) ||
        searchParams.get('slug') ||
        routeParamSlug ||
        ''
      )
        .trim()
        .toLowerCase();
      if (dynamicKey && products.length > 0) {
        const matched = products.find(
          (p) => p.slug.toLowerCase() === dynamicKey || p.id.toLowerCase() === dynamicKey
        );
        if (matched) return matched;
      }
    }

    if (products.length === 0) return null;
    const wantedId = source?.productId || settings?.productId;
    const wantedSlug = source?.productSlug;
    if (wantedId) {
      const match = products.find((p) => p.id === wantedId);
      if (match) return match;
    }
    if (wantedSlug) {
      const match = products.find((p) => p.slug.toLowerCase() === wantedSlug.toLowerCase());
      if (match) return match;
    }
    return products.find((p) => p.featured) ?? products[0];
  }, [
    lookupMode,
    pageDynamic.product,
    pageDynamic.slugParam,
    source?.queryParam,
    source?.productId,
    source?.productSlug,
    settings?.productId,
    searchParams,
    routeParamSlug,
    products,
  ]);

  if (!piece) {
    return null;
  }

  const descriptionText =
    typeof content.summaryOverride === 'string' && content.summaryOverride.trim()
      ? content.summaryOverride
      : piece.description?.[0] || '';

  return (
    <section
      id={settings?.anchorId || 'spotlight'}
      aria-labelledby={headingId}
      className="pt-spotlight pt-section border-t border-hairline bg-surface py-20 md:py-28"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-1 items-center gap-10 px-6 md:px-8 lg:grid-cols-2 lg:gap-16">
        <figure
          className={`pt-media border border-hairline bg-bg p-3 ${
            imageRight ? 'lg:order-2' : ''
          }`}
        >
          <div className="aspect-[4/5] overflow-hidden border border-gold/25 bg-raised">
            <MediaImg
              src={piece.image}
              alt={piece.alt || piece.fullName}
              width={900}
              height={1125}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        </figure>

        <div className={`pt-content ${imageRight ? 'lg:order-1' : ''}`}>
          {content.heading && (
            <p className="mb-2 font-sans text-xs font-medium text-gold-ink">{content.heading}</p>
          )}
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.8vw,4.5rem)] leading-[1.05] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={piece.fullName} />
          </h2>
          {descriptionText && (
            <RichProse
              value={descriptionText}
              className="pt-prose mt-4 max-w-[46ch] text-base leading-[1.7] text-ink-2"
            />
          )}

          <dl className="pt-specs mt-6 grid gap-2.5 border-y border-hairline py-5 text-sm">
            {[
              ['Brand & year', `${piece.maison}, ${piece.year}`],
              ['Material', piece.material],
              ['Hardware', piece.hardware],
              ['Condition', piece.condition],
            ].map(([term, val]) => (
              <div key={term} className="grid grid-cols-[120px_1fr] gap-4">
                <dt className="font-sans text-xs text-ink-3">{term}</dt>
                <dd className="text-ink">{val}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => openInquiry(piece)}
              className="pt-cta inline-flex min-h-12 cursor-pointer items-center justify-center bg-btn px-7 font-sans text-sm font-medium text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              {content.inquireLabel || 'Ask about this bag'}
            </button>
            <SmartLink
              href={`/product/${piece.slug}`}
              className="group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] hover:text-accent-ink hover:decoration-current"
            >
              <span>{content.detailsLabel || 'View full details'}</span>
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </SmartLink>
          </div>
        </div>
      </div>
    </section>
  );
};
