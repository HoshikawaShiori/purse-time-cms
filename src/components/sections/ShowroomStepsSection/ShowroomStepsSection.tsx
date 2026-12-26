import React from 'react';
import type { CtaActionSettings } from '../../../types/cms';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface StepItem {
  title: string;
  body: string;
}

interface ShowroomStepsContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  steps: StepItem[];
  ctaLabel?: string;
  ctaHref?: string;
}

interface ShowroomStepsSettings extends CtaActionSettings, Record<string, unknown> {
  anchorId?: string;
}

/**
 * Plain-English walkthrough showing visitors how showroom inquiries work
 * (no decorative step badges or numbering clutter — clean hairline grid).
 */
export const ShowroomStepsSection: React.FC<
  SectionComponentProps<ShowroomStepsContent, ShowroomStepsSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const steps = Array.isArray(content.steps) ? content.steps : [];

  return (
    <section
      id={settings?.anchorId || 'how-it-works'}
      aria-labelledby={headingId}
      className="pt-steps pt-section border-t border-hairline bg-bg py-20 md:py-28"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="mb-12 max-w-[48ch]">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.06] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title || 'How inquiries work'} />
          </h2>
          {content.lead && (
            <RichProse value={content.lead} className="pt-prose mt-3 text-base text-ink-2" />
          )}
        </div>

        <ol className="pt-grid grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step, idx) => (
            <li key={`${step.title}-${idx}`} className="pt-card border-t border-gold/55 pt-5">
              <h3 className="font-serif text-xl font-medium text-heading">{step.title}</h3>
              <p className="mt-2.5 text-[0.95rem] leading-[1.7] text-ink-2">{step.body}</p>
            </li>
          ))}
        </ol>

        {content.ctaLabel && (
          <div className="mt-10">
            <ActionTrigger
              action={settings?.ctaAction ?? 'open_inquiry'}
              href={content.ctaHref || '#inquiry'}
              targetBlank={settings?.ctaTargetBlank}
              sectionId={settings?.ctaSectionId}
              modalId={settings?.ctaModalId}
              className="pt-cta inline-flex min-h-12 items-center justify-center bg-btn px-7 font-sans text-sm font-medium text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              {content.ctaLabel}
            </ActionTrigger>
          </div>
        )}
      </div>
    </section>
  );
};
