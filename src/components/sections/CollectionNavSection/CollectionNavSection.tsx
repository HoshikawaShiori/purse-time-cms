import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useShowroom } from '../../../context/ShowroomContext';
import type { CollectionNavContent, CollectionNavSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ActionTrigger } from '../../common/ActionTrigger';
import { ArrowRightIcon } from '../../common/Icons';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

const SLOT_LAYOUT = [
  'col-span-2 md:col-span-7',
  'col-span-1 md:col-span-5 md:mt-32',
  'col-span-1 md:col-span-8',
  'col-span-2 md:col-span-4 md:self-end',
];

const SLOT_ASPECT = [
  'aspect-[4/3] md:aspect-[4/5]',
  'aspect-[3/4] md:aspect-square',
  'aspect-[3/4] md:aspect-[3/2]',
  'aspect-[4/3] md:aspect-[3/4]',
];

export const CollectionNavSection: React.FC<
  SectionComponentProps<CollectionNavContent, CollectionNavSettings>
> = ({ instanceId, content, settings }) => {
  const { homeMaisonFilter, setHomeMaisonFilter } = useShowroom();
  const navigate = useNavigate();
  const headingId = `${instanceId}-title`;
  const mode = settings?.interactionMode ?? 'filter';

  const handleTileClick = (maisonKey: 'hermes' | 'chanel' | 'bottega' | 'loewe', href?: string) => {
    if (mode === 'link') {
      navigate(href || `/gallery?maison=${maisonKey}`);
      return;
    }
    setHomeMaisonFilter(maisonKey);
    const featuredEl = document.getElementById('featured');
    if (featuredEl) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      featuredEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id={settings?.anchorId || 'collections'}
      aria-labelledby={headingId}
      className="pt-collection-nav pt-section border-y border-hairline bg-subtle py-20 md:py-24 lg:py-32"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-1 items-start gap-12 px-6 md:px-8 lg:grid-cols-[minmax(260px,320px)_1fr] lg:gap-16">
        <div className="pt-header lg:sticky lg:top-[calc(var(--nav-h)+48px)]">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title} />
          </h2>
          {content.lead && (
            <RichProse value={content.lead} className="pt-prose mt-4 max-w-[42ch] text-base text-ink-2" />
          )}
          {content.ctaLabel && (content.ctaHref || settings?.ctaAction) && (
            <ActionTrigger
              action={settings?.ctaAction}
              href={content.ctaHref}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId}
              className="pt-cta group mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 ease-showroom hover:text-accent-ink hover:decoration-current"
            >
              {content.ctaLabel}
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </ActionTrigger>
          )}
        </div>

        <ul className="pt-grid grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-12 md:gap-x-8 md:gap-y-16" role="list">
          {(content.maisons ?? []).map((item, idx) => {
            const slotIdx = idx % 4;
            const isPressed = mode === 'filter' && homeMaisonFilter === item.maisonKey;
            return (
              <li key={item.maisonKey} className={SLOT_LAYOUT[slotIdx]}>
                <button
                  type="button"
                  aria-pressed={isPressed}
                  onClick={() => handleTileClick(item.maisonKey, item.href)}
                  className="pt-card group grid w-full cursor-pointer gap-1 text-left"
                >
                  <span
                    className={`pt-card-media relative mb-4 block overflow-hidden border bg-raised transition-colors duration-150 ease-showroom ${SLOT_ASPECT[slotIdx]} ${
                      isPressed
                        ? 'border-rose outline-1 outline-offset-4 outline-rose'
                        : 'border-hairline group-hover:border-gold'
                    }`}
                  >
                    <MediaImg
                      src={sanitizeUrl(item.image, '')}
                      alt=""
                      width={1100}
                      height={1375}
                      loading="lazy"
                      decoding="async"
                      className="pt-card-img h-full w-full object-cover transition-transform duration-300 ease-showroom group-hover:scale-[1.03]"
                    />
                    {isPressed && (
                      <span className="absolute top-3 left-3 bg-rose-deep px-2.5 py-1 text-[11px] font-medium text-white">
                        Selected
                      </span>
                    )}
                  </span>
                  <span className="pt-card-title font-serif text-lg leading-[1.3] font-medium text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink md:text-xl">
                    {item.name}
                  </span>
                  <span className="pt-card-desc max-w-[36ch] text-sm text-ink-2 md:text-[0.9375rem]">
                    {item.description}
                  </span>
                  <span className="pt-card-meta mt-1 text-sm font-medium text-gold-ink">{item.countLabel}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
