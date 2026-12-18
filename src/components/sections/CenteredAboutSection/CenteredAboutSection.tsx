import React from 'react';
import type { CenteredAboutContent, CenteredAboutSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ArrowRightIcon } from '../../common/Icons';
import { BrandHeadingText } from '../../common/BrandHeadingText';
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
      className="py-24 md:py-28 lg:py-36"
    >
      <div className="mx-auto grid w-full max-w-[1304px] grid-cols-1 items-center gap-8 px-6 md:grid-cols-2 md:gap-12 md:px-8 lg:grid-cols-[1fr_minmax(0,416px)_1fr] lg:gap-16">
        <h2
          id={headingId}
          className="max-w-[18ch] justify-self-start text-left font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance md:col-span-2 lg:col-span-1 lg:max-w-[13ch] lg:justify-self-end lg:text-right"
        >
          <BrandHeadingText text={content.title} />
        </h2>

        {imgSrc && (
          <figure className="max-w-[420px] border border-hairline bg-surface p-2.5 md:max-w-none md:p-3">
            <div className="aspect-[4/5] overflow-hidden border border-gold/25 bg-raised">
              <img
                src={imgSrc}
                alt={content.imageAlt || ''}
                width={1000}
                height={1250}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </figure>
        )}

        <div className="max-w-[36ch]">
          {content.body && <p className="mb-6 text-base font-normal text-ink-2">{content.body}</p>}
          {content.ctaLabel && content.ctaHref && (
            <SmartLink
              href={content.ctaHref}
              className="group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 ease-showroom hover:text-accent-ink hover:decoration-current"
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
