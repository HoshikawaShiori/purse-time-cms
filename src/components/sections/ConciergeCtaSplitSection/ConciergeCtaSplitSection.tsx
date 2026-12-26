import React from 'react';
import type { CtaActionSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface ConciergeCtaSplitContent extends Record<string, unknown> {
  title: string;
  body: string;
  note?: string;
  image: string;
  imageAlt?: string;
  ctaLabel: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

interface ConciergeCtaSplitSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  imagePosition?: 'left' | 'right';
}

/**
 * Two-column showroom callout pairing a framed handbag photo with a direct
 * modal/email sourcing invitation and optional secondary link.
 */
export const ConciergeCtaSplitSection: React.FC<
  SectionComponentProps<ConciergeCtaSplitContent, ConciergeCtaSplitSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const imgSrc = sanitizeUrl(content.image, '');
  const imageLeft = settings?.imagePosition === 'left';

  return (
    <section
      id={settings?.anchorId || 'sourcing'}
      aria-labelledby={headingId}
      className="pt-concierge pt-section border-t border-hairline bg-subtle py-20 md:py-28"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-1 items-center gap-10 px-6 md:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-16">
        <div className={imageLeft ? 'lg:order-2' : ''}>
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.6vw,4.25rem)] leading-[1.06] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title || 'Looking for a specific handbag?'} />
          </h2>
          {content.body && (
            <RichProse
              value={content.body}
              className="pt-prose mt-4 max-w-[44ch] text-base leading-[1.7] text-ink-2"
            />
          )}
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <ActionTrigger
              action={settings?.ctaAction ?? 'open_modal'}
              href={content.ctaHref || '#modal'}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId || 'glob-modal-viewing'}
              className="pt-cta inline-flex min-h-12 items-center justify-center bg-btn px-7 font-sans text-sm font-medium text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              {content.ctaLabel || 'Request a closer look'}
            </ActionTrigger>
            {content.secondaryLabel && (
              <ActionTrigger
                action="navigate"
                href={content.secondaryHref || '/gallery'}
                className="group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] hover:text-accent-ink hover:decoration-current"
              >
                <span>{content.secondaryLabel}</span>
                <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
              </ActionTrigger>
            )}
          </div>
          {content.note && (
            <p className="mt-4 font-sans text-xs text-ink-3">{content.note}</p>
          )}
        </div>

        {imgSrc && (
          <figure
            className={`pt-media border border-hairline bg-surface p-3 ${
              imageLeft ? 'lg:order-1' : ''
            }`}
          >
            <div className="aspect-[5/4] overflow-hidden border border-gold/25 bg-raised">
              <MediaImg
                src={imgSrc}
                alt={content.imageAlt || ''}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </figure>
        )}
      </div>
    </section>
  );
};
