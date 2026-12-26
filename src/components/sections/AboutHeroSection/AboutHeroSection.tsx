import React from 'react';
import type { AboutHeroContent, AboutHeroSettings } from '../../../types/cms';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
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
      className="pt-about-hero pt-section pt-[calc(var(--nav-h)+40px)] pb-20 md:pt-[calc(var(--nav-h)+72px)] md:pb-24 lg:pb-32"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-1 items-center gap-12 px-6 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div className="pt-content">
          <h1
            id={headingId}
            className="pt-title font-script text-[clamp(3.5rem,2.4rem+3.6vw,5.75rem)] leading-[1.04] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title} />
          </h1>
          {content.lead && (
            <RichProse
              value={content.lead}
              className="pt-lead mt-6 max-w-[44ch] text-lg leading-[1.65] font-normal text-ink"
            />
          )}
          {content.subcopy && (
            <RichProse
              value={content.subcopy}
              className="pt-prose mt-4 max-w-[46ch] text-base leading-[1.65] text-ink-2"
            />
          )}
        </div>

        {imgSrc && (
          <figure className="pt-media max-w-[460px] border border-hairline bg-surface p-2.5 md:p-3 lg:max-w-none">
            <div className="aspect-[4/5] overflow-hidden border border-gold/25 bg-raised">
              <MediaImg
                src={imgSrc}
                alt={content.imageAlt || ''}
                width={1200}
                height={1500}
                {...({ fetchpriority: 'high' } as Record<string, string>)}
                className="pt-media-img h-full w-full object-cover"
              />
            </div>
          </figure>
        )}
      </div>
    </section>
  );
};
