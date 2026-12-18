import React from 'react';
import type { HeroContent, HeroSettings } from '../../../types/cms';
import { BrandHeadingText } from '../../common/BrandHeadingText';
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
      className="relative flex min-h-svh flex-col items-stretch justify-end overflow-hidden bg-hero text-hero-ink md:flex-row md:items-center md:justify-start"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-48"
        style={{
          background:
            'linear-gradient(180deg, var(--hero-scrim-top) 0%, var(--hero-scrim-mid) 55%, transparent 100%)',
        }}
      />

      {imgSrc && (
        <div className="absolute inset-x-0 top-0 h-[74svh] md:inset-y-0 md:right-0 md:left-[36%] md:h-auto">
          <img
            src={imgSrc}
            alt={content.imageAlt || ''}
            width={2000}
            height={2500}
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            style={settings?.objectPosition ? { objectPosition: settings.objectPosition } : undefined}
            className="hero-mask-desktop h-full w-full object-cover object-[50%_30%] md:object-[50%_42%] dark:brightness-90"
          />
        </div>
      )}

      <div className="relative z-20 mx-auto w-full max-w-[1304px] px-6 pt-0 pb-12 md:px-8 md:pt-[var(--nav-h)] md:pb-0">
        <div className="max-w-[32rem]">
          <h1
            id={headingId}
            className="animate-rise pl-1 font-script text-[clamp(3.75rem,2.4rem+4.2vw,6.25rem)] leading-[1.02] font-normal text-heading text-balance md:pl-0"
          >
            <BrandHeadingText text={content.title} />
          </h1>
          {content.intro && (
            <p className="animate-rise-delay mt-6 max-w-[38ch] text-base leading-[1.7] font-normal text-hero-ink-2 md:text-lg">
              {content.intro}
            </p>
          )}
          <a
            href={sanitizeUrl(content.scrollCueHref || '#about', '#about')}
            className="group mt-10 hidden items-center gap-3 text-sm font-medium text-hero-ink-2 transition-colors duration-200 ease-showroom hover:text-heading md:inline-flex"
          >
            <span className="inline-block h-px w-8 bg-gold transition-[width] duration-200 ease-showroom group-hover:w-12" aria-hidden="true" />
            <span>{content.scrollCueLabel || 'Explore the showroom'}</span>
          </a>
        </div>
      </div>
    </section>
  );
};
