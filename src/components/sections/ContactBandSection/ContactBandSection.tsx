import React from 'react';
import type { ContactBandContent, ContactBandSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const ContactBandSection: React.FC<
  SectionComponentProps<ContactBandContent, ContactBandSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const action = settings?.ctaAction ?? 'open_inquiry';

  return (
    <section
      id={settings?.anchorId || 'contact'}
      aria-labelledby={headingId}
      className="pt-contact-band pt-section border-t border-gold/60 bg-night py-24 text-night-ink lg:py-32"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-1 items-end gap-8 px-6 md:px-8 lg:grid-cols-[7fr_5fr] lg:gap-16">
        <h2
          id={headingId}
          className="pt-title pl-1 font-script text-[clamp(3.75rem,2.4rem+4.2vw,6.25rem)] leading-[1.02] font-normal text-night-ink md:pl-0"
        >
          <BrandHeadingText text={content.title} />
        </h2>
        <div className="pt-content">
          {content.body && (
            <RichProse value={content.body} className="pt-prose mb-8 max-w-[36ch] text-base text-night-ink-2" />
          )}
          <ActionTrigger
            id={`${instanceId}-cta`}
            action={action}
            href={content.ctaHref}
            targetBlank={settings?.ctaTargetBlank}
            sectionId={settings?.ctaSectionId}
            modalId={settings?.ctaModalId}
            className="pt-cta inline-flex min-h-12 items-center justify-center bg-rose-deep px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-white transition-colors duration-150 ease-showroom hover:bg-gold-deep active:scale-[0.98]"
          >
            {content.ctaLabel}
          </ActionTrigger>
          <p className="mt-4 text-xs text-night-ink-2">
            Direct email reply · No account or checkout needed
          </p>
        </div>
      </div>
    </section>
  );
};
