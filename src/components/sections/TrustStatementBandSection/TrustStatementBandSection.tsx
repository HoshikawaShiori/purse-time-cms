import React from 'react';
import type { CtaActionSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface FactItem {
  title: string;
  detail: string;
}

interface TrustStatementBandContent extends Record<string, unknown> {
  title: string;
  body: string;
  facts: FactItem[];
  ctaLabel?: string;
  ctaHref?: string;
}

interface TrustStatementBandSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
}

/**
 * High-contrast editorial statement block summarizing in-person inspection,
 * natural-light photography, and direct email replies, paired with a modal/link CTA.
 */
export const TrustStatementBandSection: React.FC<
  SectionComponentProps<TrustStatementBandContent, TrustStatementBandSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const facts = Array.isArray(content.facts) ? content.facts : [];

  return (
    <section
      id={settings?.anchorId || 'inspection'}
      aria-labelledby={headingId}
      className="pt-trust-band pt-section border-t border-gold/50 bg-night py-20 text-night-ink md:py-28"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] gap-12 px-6 md:px-8">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[7fr_5fr] lg:gap-14">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(3rem,2.2rem+3vw,4.75rem)] leading-[1.04] font-normal text-night-ink text-balance"
          >
            <BrandHeadingText text={content.title || 'Every bag checked in person'} />
          </h2>
          <div>
            {content.body && (
              <RichProse
                value={content.body}
                className="pt-prose max-w-[44ch] text-base leading-[1.7] text-night-ink-2"
              />
            )}
            {content.ctaLabel && (
              <div className="mt-6">
                <ActionTrigger
                  action={settings?.ctaAction ?? 'open_modal'}
                  href={content.ctaHref || '#modal'}
                  targetBlank={settings?.ctaTargetBlank}
                  sectionId={settings?.ctaSectionId}
                  modalId={settings?.ctaModalId || 'glob-modal-care'}
                  className="pt-cta group inline-flex min-h-11 items-center gap-2 font-medium text-night-ink underline decoration-gold-soft decoration-[1px] underline-offset-[6px] transition-colors hover:text-gold-soft"
                >
                  <span>{content.ctaLabel}</span>
                  <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
                </ActionTrigger>
              </div>
            )}
          </div>
        </div>

        {facts.length > 0 && (
          <div className="pt-grid grid grid-cols-1 gap-6 border-t border-night-line pt-8 md:grid-cols-3 md:gap-10">
            {facts.map((fact, idx) => (
              <div key={`${fact.title}-${idx}`}>
                <h3 className="font-serif text-lg font-medium text-gold-soft">{fact.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-night-ink-2">{fact.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
