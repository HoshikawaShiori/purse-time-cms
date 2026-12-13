import React from 'react';
import type { HousesIndexContent, HousesIndexSettings } from '../../../types/cms';
import { ArrowRightIcon } from '../../common/Icons';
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
      className="border-t border-hairline bg-bg py-20 md:py-24 lg:py-32"
    >
      <div className="mx-auto w-full max-w-[1304px] px-5 md:px-8">
        <div className="mb-7 flex flex-col items-start justify-between gap-3 md:mb-10 md:flex-row md:items-end md:gap-6">
          <h2
            id={headingId}
            className="font-script text-[clamp(2.5rem,1.7rem+2.2vw,3.5rem)] leading-[1.12] font-semibold text-heading text-balance"
          >
            {content.title}
          </h2>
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

        <ul className="border-t border-hairline" role="list">
          {(content.houses ?? []).map((house) => (
            <li key={house.name}>
              <SmartLink
                href={house.href}
                className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 border-b border-hairline py-5 transition-colors duration-150 ease-showroom hover:border-b-gold md:grid-cols-[minmax(180px,260px)_1fr_auto] md:gap-6 md:py-6"
              >
                <span className="font-serif text-xl font-bold text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink">
                  {house.name}
                </span>
                <span className="order-3 col-span-2 text-[0.9375rem] text-ink-2 md:order-none md:col-span-1">
                  {house.note}
                </span>
                <span
                  aria-hidden="true"
                  className="text-lg text-gold-ink transition-all duration-150 ease-showroom group-hover:translate-x-1 group-hover:text-accent-ink"
                >
                  →
                </span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
