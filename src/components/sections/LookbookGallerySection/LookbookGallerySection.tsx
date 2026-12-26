import React from 'react';
import { sanitizeUrl } from '../../../utils/url';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { MediaImg } from '../../common/MediaImg';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface LookbookPhoto {
  image: string;
  alt?: string;
  caption?: string;
}

interface LookbookGalleryContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  photos: LookbookPhoto[];
}

interface LookbookGallerySettings extends Record<string, unknown> {
  anchorId?: string;
}

const SPAN_CLASSES = [
  'md:col-span-7',
  'md:col-span-5',
  'md:col-span-5',
  'md:col-span-7',
];

const ASPECT_CLASSES = [
  'aspect-[4/3]',
  'aspect-[4/5]',
  'aspect-[4/5]',
  'aspect-[16/10]',
];

/**
 * Editorial asymmetric 4-photo lookbook grid for showcasing leather textures,
 * stitching details, hardware clasps, and seasonal pairings.
 */
export const LookbookGallerySection: React.FC<
  SectionComponentProps<LookbookGalleryContent, LookbookGallerySettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const photos = Array.isArray(content.photos) ? content.photos : [];

  return (
    <section
      id={settings?.anchorId || 'lookbook'}
      aria-labelledby={headingId}
      className="pt-lookbook pt-section border-t border-hairline bg-bg py-20 md:py-28"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="mb-10 max-w-[44ch] md:mb-14">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.06] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title || 'Closer look'} />
          </h2>
          {content.lead && (
            <RichProse value={content.lead} className="pt-prose mt-3 text-base text-ink-2" />
          )}
        </div>

        <div className="pt-grid grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
          {photos.map((photo, idx) => {
            const src = sanitizeUrl(photo.image, '');
            if (!src) return null;
            return (
              <figure
                key={`${src}-${idx}`}
                className={`pt-media flex flex-col ${SPAN_CLASSES[idx % 4]}`}
              >
                <div
                  className={`overflow-hidden border border-hairline bg-surface p-2 ${ASPECT_CLASSES[idx % 4]}`}
                >
                  <MediaImg
                    src={src}
                    alt={photo.alt || photo.caption || ''}
                    loading="lazy"
                    className="pt-media-img h-full w-full object-cover transition-transform duration-300 ease-showroom hover:scale-[1.02]"
                  />
                </div>
                {photo.caption && (
                  <figcaption className="pt-media-caption mt-2.5 text-sm text-ink-2">
                    {photo.caption}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
};
