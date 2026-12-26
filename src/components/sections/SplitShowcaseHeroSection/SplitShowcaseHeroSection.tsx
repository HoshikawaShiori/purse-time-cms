import React from 'react';
import type { CtaActionSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface SplitShowcaseHeroContent extends Record<string, unknown> {
  title: string;
  body?: string;
  image: string;
  imageAlt?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

interface SplitShowcaseHeroSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  imagePosition?: 'right' | 'left';
  secondaryCtaAction?: 'navigate' | 'link' | 'scroll_section' | 'open_modal' | 'open_inquiry';
  secondaryCtaSectionId?: string;
  secondaryCtaModalId?: string;
  secondaryCtaTargetBlank?: boolean;
}

/**
 * 50/50 full-height editorial split hero pairing a crisp headline + two actions
 * with an edge-to-edge vertical handbag photograph.
 */
export const SplitShowcaseHeroSection: React.FC<
  SectionComponentProps<SplitShowcaseHeroContent, SplitShowcaseHeroSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const imgSrc = sanitizeUrl(content.image, '');
  const imageLeft = settings?.imagePosition === 'left';

  return (
    <section
      id={settings?.anchorId || 'top'}
      aria-labelledby={headingId}
      className="pt-split-hero pt-section grid min-h-[min(86svh,820px)] grid-cols-1 border-b border-hairline bg-bg pt-[var(--nav-h)] lg:grid-cols-2 lg:pt-0"
    >
      <div
        className={`pt-content flex flex-col justify-center px-6 py-14 md:px-12 lg:py-24 ${
          imageLeft
            ? 'lg:order-2 lg:pr-[max(32px,calc((100vw-1240px)/2))] lg:pl-16'
            : 'lg:pr-16 lg:pl-[max(32px,calc((100vw-1240px)/2))]'
        }`}
      >
        <div className="max-w-[34rem]">
          <h1
            id={headingId}
            className="pt-title font-script text-[clamp(3.15rem,2.2rem+3.4vw,5.25rem)] leading-[1.04] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title || 'Selected handbags, photographed clearly'} />
          </h1>
          {content.body && (
            <RichProse
              value={content.body}
              className="pt-prose mt-5 max-w-[44ch] text-base leading-[1.7] text-ink-2 md:text-lg"
            />
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            {content.ctaLabel && (
              <ActionTrigger
                action={settings?.ctaAction ?? 'navigate'}
                href={content.ctaHref || '/gallery'}
                targetBlank={settings?.ctaTargetBlank}
                sectionId={settings?.ctaSectionId}
                modalId={settings?.ctaModalId}
                className="pt-cta group inline-flex min-h-12 items-center justify-center gap-2 bg-btn px-6 text-[0.9375rem] font-medium text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
              >
                <span>{content.ctaLabel}</span>
                <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
              </ActionTrigger>
            )}
            {content.secondaryLabel && (
              <ActionTrigger
                action={settings?.secondaryCtaAction ?? 'open_inquiry'}
                href={content.secondaryHref || '#inquiry'}
                targetBlank={settings?.secondaryCtaTargetBlank}
                sectionId={settings?.secondaryCtaSectionId}
                modalId={settings?.secondaryCtaModalId}
                className="pt-cta inline-flex min-h-11 items-center font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 hover:text-accent-ink hover:decoration-current"
              >
                {content.secondaryLabel}
              </ActionTrigger>
            )}
          </div>
        </div>
      </div>

      {imgSrc && (
        <figure
          className={`pt-media relative min-h-[380px] overflow-hidden bg-raised lg:min-h-full ${
            imageLeft ? 'lg:order-1' : ''
          }`}
        >
          <MediaImg
            src={imgSrc}
            alt={content.imageAlt || ''}
            width={1600}
            height={2000}
            className="pt-media-img absolute inset-0 h-full w-full object-cover"
          />
        </figure>
      )}
    </section>
  );
};
