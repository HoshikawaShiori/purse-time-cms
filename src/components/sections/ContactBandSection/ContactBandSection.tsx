import React from 'react';
import { useShowroom } from '../../../context/ShowroomContext';
import type { ContactBandContent, ContactBandSettings } from '../../../types/cms';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const ContactBandSection: React.FC<
  SectionComponentProps<ContactBandContent, ContactBandSettings>
> = ({ instanceId, content, settings }) => {
  const { openInquiry } = useShowroom();
  const headingId = `${instanceId}-title`;
  const action = settings?.ctaAction ?? 'open_inquiry';

  return (
    <section
      id={settings?.anchorId || 'contact'}
      aria-labelledby={headingId}
      className="border-t-2 border-gold bg-night py-24 text-night-ink lg:py-36"
    >
      <div className="mx-auto grid w-full max-w-[1304px] grid-cols-1 items-end gap-8 px-5 md:px-8 lg:grid-cols-[7fr_5fr] lg:gap-16">
        <h2
          id={headingId}
          className="font-script text-[clamp(3.5rem,2.2rem+4.2vw,6rem)] leading-[1.02] font-bold text-night-ink"
        >
          {content.title}
        </h2>
        <div>
          {content.body && (
            <p className="mb-8 max-w-[36ch] text-base text-night-ink-2">{content.body}</p>
          )}
          {action === 'link' && content.ctaHref ? (
            <SmartLink
              href={content.ctaHref}
              className="inline-flex min-h-12 items-center justify-center bg-rose-deep px-6 font-bold tracking-[0.02em] text-white transition-colors duration-150 ease-showroom hover:bg-gold-deep active:scale-[0.98]"
            >
              {content.ctaLabel}
            </SmartLink>
          ) : (
            <button
              type="button"
              id="generalInquiry"
              onClick={() => openInquiry(null)}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center bg-rose-deep px-6 font-bold tracking-[0.02em] text-white transition-colors duration-150 ease-showroom hover:bg-gold-deep active:scale-[0.98]"
            >
              {content.ctaLabel}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
