import React from 'react';
import type { CenteredAboutContent, CenteredAboutSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ArrowRightIcon } from '../../common/Icons';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const CenteredAboutSection: React.FC<
  SectionComponentProps<CenteredAboutContent, CenteredAboutSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const imgSrc = sanitizeUrl(content.image, '');

  return (
    <section
      id={settings?.anchorId || 'about'}
      aria-labelledby={headingId}
      className="py-20 md:py-24 lg:py-32"
    >
      <div className="mx-auto grid w-full max-w-[1304px] grid-cols-1 items-center gap-8 px-5 md:grid-cols-2 md:gap-12 md:px-8 lg:grid-cols-[1fr_minmax(0,400px)_1fr] lg:gap-16">
        <h2
          id={headingId}
          className="max-w-[18ch] justify-self-start text-left font-script text-[clamp(2.5rem,1.7rem+2.2vw,3.5rem)] leading-[1.12] font-semibold text-heading text-balance md:col-span-2 lg:col-span-1 lg:max-w-[13ch] lg:justify-self-end lg:text-right"
        >
          {content.title}
        </h2>

        {imgSrc && (
          <figure className="aspect-[4/5] max-w-[420px] overflow-hidden border border-hairline bg-raised md:max-w-none">
            <img
              src={imgSrc}
              alt={content.imageAlt || ''}
              width={1000}
              height={1250}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </figure>
        )}

        <div className="max-w-[36ch]">
          {content.body && <p className="mb-6 text-[0.975rem] text-ink-2">{content.body}</p>}
          {content.ctaLabel && content.ctaHref && (
            <SmartLink
              href={content.ctaHref}
              className="group inline-flex min-h-11 items-center gap-2.5 font-bold text-heading underline decoration-gold decoration-[1.5px] underline-offset-[6px] transition-colors duration-150 ease-showroom hover:text-accent-ink hover:decoration-current"
            >
              {content.ctaLabel}
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </SmartLink>
          )}
        </div>
      </div>
    </section>
  );
};
