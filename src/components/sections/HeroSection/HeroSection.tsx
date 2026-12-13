import React from 'react';
import type { HeroContent, HeroSettings } from '../../../types/cms';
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
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[180px]"
        style={{ background: 'linear-gradient(180deg, var(--hero-scrim-top), transparent)' }}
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

      <div className="relative z-20 mx-auto w-full max-w-[1304px] px-5 pt-0 pb-12 md:px-8 md:pt-[var(--nav-h)] md:pb-0">
        <div className="max-w-[31rem]">
          <h1
            id={headingId}
            className="animate-rise font-script text-[clamp(3.5rem,2.2rem+3.8vw,5.75rem)] leading-[1.05] font-bold text-heading text-balance"
          >
            {content.title}
          </h1>
          {content.intro && (
            <p className="animate-rise-delay mt-6 max-w-[36ch] text-[0.975rem] leading-[1.7] text-hero-ink-2 md:text-[1.0625rem]">
              {content.intro}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
