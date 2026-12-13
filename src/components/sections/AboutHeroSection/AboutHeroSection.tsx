import React from 'react';
import type { AboutHeroContent, AboutHeroSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const AboutHeroSection: React.FC<
  SectionComponentProps<AboutHeroContent, AboutHeroSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const imgSrc = sanitizeUrl(content.image, '');

  return (
    <section
      id={settings?.anchorId}
      aria-labelledby={headingId}
      className="pt-[calc(var(--nav-h)+40px)] pb-20 md:pt-[calc(var(--nav-h)+72px)] md:pb-24 lg:pb-32"
    >
      <div className="mx-auto grid w-full max-w-[1304px] grid-cols-1 items-center gap-10 px-5 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div>
          <h1
            id={headingId}
            className="font-script text-[clamp(3.25rem,2.2rem+3.4vw,5.25rem)] leading-[1.05] font-bold text-heading text-balance"
          >
            {content.title}
          </h1>
          {content.lead && (
            <p className="mt-6 max-w-[44ch] text-lg leading-[1.7] text-ink">{content.lead}</p>
          )}
          {content.subcopy && (
            <p className="mt-[18px] max-w-[46ch] text-[0.975rem] leading-[1.7] text-ink-2">
              {content.subcopy}
            </p>
          )}
        </div>

        {imgSrc && (
          <figure className="aspect-[4/5] max-w-[460px] overflow-hidden border border-hairline bg-raised lg:max-w-none">
            <img
              src={imgSrc}
              alt={content.imageAlt || ''}
              width={1200}
              height={1500}
              {...({ fetchpriority: 'high' } as Record<string, string>)}
              className="h-full w-full object-cover"
            />
          </figure>
        )}
      </div>
    </section>
  );
};
