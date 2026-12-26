import React from 'react';
import type { HeroContent, HeroSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import { sanitizeUrl } from '../../../utils/url';

export interface SectionComponentProps<TContent, TSettings> {
  instanceId: string;
  content: TContent;
  settings?: TSettings;
}

export const HeroSection: React.FC<SectionComponentProps<HeroContent, HeroSettings>> = ({
  instanceId,
  content,
  settings,
}) => {
  const headingId = `${instanceId}-title`;
  const anchorId = settings?.anchorId || 'top';
  const imgSrc = sanitizeUrl(content.image, '');

  return (
    <section
      id={anchorId}
      aria-labelledby={headingId}
      className="pt-hero pt-section relative flex min-h-svh flex-col items-stretch justify-end overflow-hidden bg-hero text-hero-ink md:flex-row md:items-center md:justify-start"
    >
      <div
        aria-hidden="true"
        className="pt-hero-scrim pointer-events-none absolute inset-x-0 top-0 z-10 h-48"
        style={{
          background:
            'linear-gradient(180deg, var(--hero-scrim-top) 0%, var(--hero-scrim-mid) 55%, transparent 100%)',
        }}
      />

      {imgSrc && (
        <div className="pt-hero-media absolute inset-x-0 top-0 h-[74svh] md:inset-y-0 md:right-0 md:left-[36%] md:h-auto">
          <MediaImg
            src={imgSrc}
            alt={content.imageAlt || ''}
            width={2000}
            height={2500}
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            style={settings?.objectPosition ? { objectPosition: settings.objectPosition } : undefined}
            className="pt-media-img hero-mask-desktop h-full w-full object-cover object-[50%_30%] md:object-[50%_42%] dark:brightness-90"
          />
        </div>
      )}

      {/* Subtle bottom scrim on phones for crisp headline readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[52svh] bg-gradient-to-t from-hero via-hero/85 to-transparent md:hidden"
      />

      <div className="pt-container relative z-20 mx-auto w-full max-w-[1304px] px-6 pt-0 pb-12 md:px-8 md:pt-[var(--nav-h)] md:pb-0">
        <div className="pt-hero-content max-w-[34rem]">
          <h1
            id={headingId}
            className="pt-title animate-rise pl-1 font-script text-[clamp(3.35rem,2.2rem+4vw,5.75rem)] leading-[1.04] font-normal text-heading text-balance md:pl-0"
          >
            <BrandHeadingText text={content.title} />
          </h1>
          {content.intro && (
            <RichProse
              value={content.intro}
              className="pt-prose animate-rise-delay mt-5 max-w-[40ch] text-base leading-[1.7] font-normal text-hero-ink-2 md:mt-6 md:text-lg"
            />
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 md:mt-10">
            <ActionTrigger
              action={settings?.ctaAction ?? 'navigate'}
              href={typeof content.ctaHref === 'string' && content.ctaHref.trim() ? content.ctaHref : '/gallery'}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId}
              className="pt-cta group inline-flex min-h-12 items-center justify-center gap-2 bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              <span>
                {typeof content.ctaLabel === 'string' && content.ctaLabel.trim()
                  ? content.ctaLabel
                  : 'Browse all bags'}
              </span>
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </ActionTrigger>
            <ActionTrigger
              action={settings?.secondaryCtaAction ?? 'scroll_section'}
              href={content.scrollCueHref || '#about'}
              targetBlank={settings?.secondaryCtaTargetBlank}
              sectionId={settings?.secondaryCtaSectionId || (content.scrollCueHref || '#about')}
              modalId={settings?.secondaryCtaModalId}
              className="pt-cta group inline-flex min-h-11 items-center gap-3 text-sm font-medium text-hero-ink-2 transition-colors duration-200 ease-showroom hover:text-heading"
            >
              <span
                className="pt-cta-line inline-block h-px w-8 bg-gold transition-[width] duration-200 ease-showroom group-hover:w-12"
                aria-hidden="true"
              />
              <span>{content.scrollCueLabel || 'See how it works'}</span>
            </ActionTrigger>
          </div>
        </div>
      </div>
    </section>
  );
};
