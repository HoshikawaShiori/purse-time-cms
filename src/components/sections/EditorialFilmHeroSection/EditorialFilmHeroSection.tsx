import React from 'react';
import { useResolvedMediaUrl } from '../../../hooks/useResolvedMediaUrl';
import type { CtaActionSettings } from '../../../types/cms';
import { sanitizeUrl } from '../../../utils/url';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface EditorialFilmHeroContent extends Record<string, unknown> {
  title: string;
  body?: string;
  image: string;
  imageAlt?: string;
  videoUrl?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

interface EditorialFilmHeroSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  alignment?: 'left' | 'center';
}

/**
 * Full-bleed campaign banner supporting either a still handbag photograph or a subtle looping
 * background video, paired with a high-contrast dark scrim for clear readability.
 */
export const EditorialFilmHeroSection: React.FC<
  SectionComponentProps<EditorialFilmHeroContent, EditorialFilmHeroSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const imgSrc = sanitizeUrl(content.image, '');
  const rawVideo = sanitizeUrl(content.videoUrl || '', '');
  const resolvedVideo = useResolvedMediaUrl(rawVideo);
  const centered = settings?.alignment === 'center';

  return (
    <section
      id={settings?.anchorId || 'top'}
      aria-labelledby={headingId}
      className="pt-film-hero pt-section relative flex min-h-[min(82svh,760px)] items-end overflow-hidden bg-[#141312] text-[#FAF8F5] md:items-center"
    >
      <div className="pt-hero-media absolute inset-0 z-0">
        {resolvedVideo ? (
          <video
            src={resolvedVideo}
            poster={imgSrc || undefined}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            className="h-full w-full object-cover"
          />
        ) : (
          imgSrc && (
            <MediaImg
              src={imgSrc}
              alt={content.imageAlt || ''}
              width={2000}
              height={1300}
              className="pt-media-img h-full w-full object-cover"
            />
          )
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#141312]/90 via-[#141312]/50 to-[#141312]/35"
        />
      </div>

      <div
        className={`pt-container relative z-10 mx-auto w-full max-w-[1304px] px-6 pt-32 pb-16 md:px-8 md:py-24 ${
          centered ? 'flex flex-col items-center text-center' : ''
        }`}
      >
        <div className="max-w-[38rem]">
          <h1
            id={headingId}
            className="pt-title font-script text-[clamp(3.35rem,2.4rem+3.8vw,5.75rem)] leading-[1.03] font-normal text-[#FAF8F5] text-balance"
          >
            <BrandHeadingText text={content.title || 'Seasonal handbag edit'} />
          </h1>
          {content.body && (
            <RichProse
              value={content.body}
              className={`pt-prose mt-5 max-w-[44ch] text-base leading-[1.7] text-[#E6E0D6] md:text-lg ${
                centered ? 'mx-auto' : ''
              }`}
            />
          )}
          {content.ctaLabel && (
            <div className="mt-8">
              <ActionTrigger
                action={settings?.ctaAction ?? 'navigate'}
                href={content.ctaHref || '/gallery'}
                targetBlank={settings?.ctaTargetBlank}
                sectionId={settings?.ctaSectionId}
                modalId={settings?.ctaModalId}
                className="pt-cta inline-flex min-h-12 items-center justify-center bg-rose-deep px-7 text-[0.9375rem] font-medium text-white transition-colors duration-150 ease-showroom hover:bg-gold-deep active:scale-[0.98]"
              >
                {content.ctaLabel}
              </ActionTrigger>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
