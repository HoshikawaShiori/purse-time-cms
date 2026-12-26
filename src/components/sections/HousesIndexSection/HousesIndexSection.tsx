import React from 'react';
import type { HousesIndexContent, HousesIndexSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { ArrowRightIcon } from '../../common/Icons';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const HousesIndexSection: React.FC<
  SectionComponentProps<HousesIndexContent, HousesIndexSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;

  return (
    <section
      id={settings?.anchorId}
      aria-labelledby={headingId}
      className="pt-houses-index pt-section border-t border-hairline bg-bg py-20 md:py-24 lg:py-32"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="pt-header mb-8 flex flex-col items-start justify-between gap-4 md:mb-12 md:flex-row md:items-end md:gap-6">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title} />
          </h2>
          {content.ctaLabel && (content.ctaHref || settings?.ctaAction) && (
            <ActionTrigger
              action={settings?.ctaAction}
              href={content.ctaHref}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId}
              className="pt-cta group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 ease-showroom hover:text-accent-ink hover:decoration-current"
            >
              {content.ctaLabel}
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </ActionTrigger>
          )}
        </div>

        <ul className="pt-list border-t border-hairline" role="list">
          {(content.houses ?? []).map((house) => (
            <li key={house.name}>
              <SmartLink
                href={house.href}
                className="pt-list-row group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-hairline px-3 py-6 transition-colors duration-150 ease-showroom hover:border-b-gold hover:bg-subtle/70 md:grid-cols-[minmax(180px,260px)_1fr_auto] md:gap-6 md:px-4"
              >
                <span className="pt-row-title font-serif text-xl font-medium text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink">
                  {house.name}
                </span>
                <span className="pt-row-note order-3 col-span-2 text-[0.9375rem] text-ink-2 md:order-none md:col-span-1">
                  {house.note}
                </span>
                <ArrowRightIcon className="text-gold-ink transition-[color,transform] duration-150 ease-showroom group-hover:translate-x-1 group-hover:text-accent-ink" />
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
