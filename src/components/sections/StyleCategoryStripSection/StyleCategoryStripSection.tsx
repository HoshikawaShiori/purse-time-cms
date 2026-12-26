import React, { useMemo } from 'react';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import { sanitizeUrl } from '../../../utils/url';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { MediaImg } from '../../common/MediaImg';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface StyleCardItem {
  label: string;
  silhouetteKey?: string;
  note?: string;
  image: string;
  href: string;
}

interface StyleCategoryStripContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  items: StyleCardItem[];
}

interface StyleCategoryStripSettings extends Record<string, unknown> {
  anchorId?: string;
}

/**
 * 4-tile visual bag style browser (Top Handle, Flap, Crossbody, Evening)
 * showing live inventory counts pulled directly from the showroom catalog.
 */
export const StyleCategoryStripSection: React.FC<
  SectionComponentProps<StyleCategoryStripContent, StyleCategoryStripSettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts } = useShowroom();
  const { items: products } = useProductsQuery({ sort: 'curated' }, ssrProducts);
  const headingId = `${instanceId}-title`;
  const cards = Array.isArray(content.items) ? content.items : [];

  const countsBySilhouette = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      const key = (p.silhouette || '').toLowerCase();
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    return map;
  }, [products]);

  return (
    <section
      id={settings?.anchorId || 'styles'}
      aria-labelledby={headingId}
      className="pt-style-strip pt-section border-t border-hairline bg-bg py-20 md:py-24"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2
              id={headingId}
              className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.06] font-normal text-heading text-balance"
            >
              <BrandHeadingText text={content.title || 'Browse by bag style'} />
            </h2>
            {content.lead && (
              <p className="pt-prose mt-3 max-w-[48ch] text-base text-ink-2">{content.lead}</p>
            )}
          </div>
          <SmartLink
            href="/gallery"
            className="pt-cta group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] hover:text-accent-ink hover:decoration-current"
          >
            <span>View all bags</span>
            <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
          </SmartLink>
        </div>

        <div className="pt-grid grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, idx) => {
            const imgSrc = sanitizeUrl(card.image, '');
            const count = card.silhouetteKey
              ? countsBySilhouette.get(card.silhouetteKey.toLowerCase())
              : undefined;
            return (
              <SmartLink
                key={`${card.label}-${idx}`}
                href={card.href || '/gallery'}
                className="pt-card group flex flex-col border border-hairline bg-surface transition-colors duration-150 hover:border-gold"
              >
                {imgSrc && (
                  <div className="aspect-[4/3] overflow-hidden border-b border-hairline bg-raised">
                    <MediaImg
                      src={imgSrc}
                      alt={card.label}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-showroom group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between gap-2 p-5">
                  <div>
                    <h3 className="pt-card-title font-serif text-lg font-medium text-heading transition-colors group-hover:text-accent-ink">
                      {card.label}
                    </h3>
                    {card.note && (
                      <p className="mt-1 text-sm text-ink-2">{card.note}</p>
                    )}
                  </div>
                  <span className="mt-2 inline-flex items-center justify-between text-xs font-medium text-gold-ink">
                    <span>
                      {typeof count === 'number'
                        ? `${count} ${count === 1 ? 'bag' : 'bags'} available`
                        : 'Browse style'}
                    </span>
                    <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
                  </span>
                </div>
              </SmartLink>
            );
          })}
        </div>
      </div>
    </section>
  );
};
