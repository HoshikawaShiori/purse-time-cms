import React from 'react';
import type { CtaActionSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface MinimalBannerHeroContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

interface MinimalBannerHeroSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
  alignment?: 'left' | 'center';
}

/**
 * Clean typography-first page opening for Brand Guides, Lookbooks, FAQ, or Policy pages.
 */
export const MinimalBannerHeroSection: React.FC<
  SectionComponentProps<MinimalBannerHeroContent, MinimalBannerHeroSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const centered = settings?.alignment === 'center';

  return (
    <section
      id={settings?.anchorId || 'top'}
      aria-labelledby={headingId}
      className="pt-minimal-hero pt-section border-b border-hairline bg-bg pt-[calc(var(--nav-h)+3.5rem)] pb-16 md:pt-[calc(var(--nav-h)+4.5rem)] md:pb-20"
    >
      <div
        className={`pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8 ${
          centered ? 'flex flex-col items-center text-center' : ''
        }`}
      >
        <h1
          id={headingId}
          className="pt-title max-w-[20ch] font-script text-[clamp(3.25rem,2.4rem+3.2vw,5.25rem)] leading-[1.04] font-normal text-heading text-balance"
        >
          <BrandHeadingText text={content.title || 'Showroom guide'} />
        </h1>
        {content.lead && (
          <RichProse
            value={content.lead}
            className={`pt-prose mt-4 max-w-[52ch] text-base leading-[1.7] text-ink-2 md:text-lg ${
              centered ? 'mx-auto' : ''
            }`}
          />
        )}
        {content.ctaLabel && (content.ctaHref || settings?.ctaAction) && (
          <div className="mt-7">
            <ActionTrigger
              action={settings?.ctaAction ?? 'navigate'}
              href={content.ctaHref || '/gallery'}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId}
              className="pt-cta group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 ease-showroom hover:text-accent-ink hover:decoration-current"
            >
              <span>{content.ctaLabel}</span>
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </ActionTrigger>
          </div>
        )}
      </div>
    </section>
  );
};
