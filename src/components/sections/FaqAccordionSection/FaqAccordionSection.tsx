import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { CtaActionSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqAccordionContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  ctaLabel?: string;
  ctaHref?: string;
  items: FaqItem[];
}

interface FaqAccordionSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
}

/**
 * Accessible two-column FAQ accordion answering buyer questions about
 * condition notes, measurements, authentication checks, and direct email replies.
 */
export const FaqAccordionSection: React.FC<
  SectionComponentProps<FaqAccordionContent, FaqAccordionSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const items = Array.isArray(content.items) ? content.items : [];
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id={settings?.anchorId || 'faq'}
      aria-labelledby={headingId}
      className="pt-faq pt-section border-t border-hairline bg-surface py-20 md:py-28"
    >
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-1 gap-10 px-6 md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
        <div className="pt-header">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.06] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title || 'Common questions'} />
          </h2>
          {content.lead && (
            <RichProse
              value={content.lead}
              className="pt-prose mt-4 max-w-[38ch] text-base text-ink-2"
            />
          )}
          {content.ctaLabel && (content.ctaHref || settings?.ctaAction) && (
            <div className="mt-6">
              <ActionTrigger
                action={settings?.ctaAction ?? 'open_inquiry'}
                href={content.ctaHref || '#inquiry'}
                targetBlank={settings?.ctaTargetBlank}
                sectionId={settings?.ctaSectionId}
                modalId={settings?.ctaModalId}
                className="pt-cta group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 hover:text-accent-ink hover:decoration-current"
              >
                <span>{content.ctaLabel}</span>
                <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
              </ActionTrigger>
            </div>
          )}
        </div>

        <div className="pt-faq-list border-t border-hairline">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `${instanceId}-faq-${idx}`;
            return (
              <div key={`${item.question}-${idx}`} className="border-b border-hairline">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="pt-faq-question flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left font-serif text-lg font-medium text-heading transition-colors hover:text-accent-ink"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-gold-ink transition-transform duration-200 ease-showroom ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div id={panelId} className="pt-faq-answer pb-6 pr-8 text-[0.95rem] leading-[1.7] text-ink-2">
                    <RichProse value={item.answer} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
