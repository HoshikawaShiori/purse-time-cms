import React from 'react';
import type { EditorialSplitContent, EditorialSplitSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ActionTrigger } from '../../common/ActionTrigger';
import { ArrowRightIcon } from '../../common/Icons';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const EditorialSplitSection: React.FC<
  SectionComponentProps<EditorialSplitContent, EditorialSplitSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const imgSrc = sanitizeUrl(content.image, '');
  const isImageLeft = settings?.imagePosition === 'left';

  return (
    <section
      id={settings?.anchorId}
      aria-labelledby={headingId}
      className={`pt-editorial-split pt-section grid grid-cols-1 border-t border-hairline bg-surface md:min-h-[clamp(560px,78vh,760px)] ${
        isImageLeft
          ? 'md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'
          : 'md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
      }`}
    >
      <div
        className={`pt-content self-center px-6 pt-20 pb-12 md:py-24 ${
          isImageLeft
            ? 'md:order-2 md:pl-16 md:pr-[max(32px,calc((100vw-1240px)/2))]'
            : 'md:pr-16 md:pl-[max(32px,calc((100vw-1240px)/2))]'
        }`}
      >
        <h2
          id={headingId}
          className="pt-title mb-6 font-script text-[clamp(2.75rem,2rem+2.6vw,4.25rem)] leading-[1.06] font-normal text-heading text-balance"
        >
          <BrandHeadingText text={content.title} />
        </h2>
        {(content.paragraphs ?? []).map((para, index) => (
          <RichProse
            key={index}
            value={para}
            className={`pt-prose max-w-[44ch] text-base leading-[1.7] text-ink-2 ${
              index === 0 ? '' : 'mt-4'
            }`}
          />
        ))}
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

      {imgSrc && (
        <figure
          className={`pt-media relative aspect-[4/3] bg-raised md:aspect-auto ${
            isImageLeft ? 'md:order-1' : ''
          }`}
        >
          <MediaImg
            src={imgSrc}
            alt={content.imageAlt || ''}
            width={1800}
            height={1350}
            loading="lazy"
            className="pt-media-img absolute inset-0 h-full w-full object-cover"
          />
        </figure>
      )}
    </section>
  );
};
