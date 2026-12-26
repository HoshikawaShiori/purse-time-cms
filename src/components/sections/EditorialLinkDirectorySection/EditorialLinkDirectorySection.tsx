import React from 'react';
import type { ActionBehavior } from '../../../types/site';
import { ActionTrigger } from '../../common/ActionTrigger';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { ArrowRightIcon } from '../../common/Icons';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface DirectoryItem {
  title: string;
  description?: string;
  href?: string;
  sectionId?: string;
  modalId?: string;
  action?: ActionBehavior;
}

interface EditorialLinkDirectoryContent extends Record<string, unknown> {
  title: string;
  lead?: string;
  items: DirectoryItem[];
}

interface EditorialLinkDirectorySettings extends Record<string, unknown> {
  anchorId?: string;
  columns?: 2 | 3;
}

/**
 * Structured multi-column directory linking visitors to brand edits, condition guides,
 * care pages, or managed modal popups.
 */
export const EditorialLinkDirectorySection: React.FC<
  SectionComponentProps<EditorialLinkDirectoryContent, EditorialLinkDirectorySettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const items = Array.isArray(content.items) ? content.items : [];
  const cols = settings?.columns === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2';

  return (
    <section
      id={settings?.anchorId || 'directory'}
      aria-labelledby={headingId}
      className="pt-directory pt-section border-t border-hairline bg-subtle py-20 md:py-28"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <div className="mb-10 max-w-[48ch]">
          <h2
            id={headingId}
            className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.06] font-normal text-heading text-balance"
          >
            <BrandHeadingText text={content.title || 'Explore the showroom'} />
          </h2>
          {content.lead && (
            <p className="pt-prose mt-3 text-base text-ink-2">{content.lead}</p>
          )}
        </div>

        <div className={`pt-grid grid grid-cols-1 gap-4 ${cols}`}>
          {items.map((item, idx) => {
            const inferredAction: ActionBehavior =
              item.action ??
              (item.modalId
                ? 'open_modal'
                : item.sectionId || item.href?.startsWith('#')
                  ? 'scroll_section'
                  : 'navigate');
            return (
              <ActionTrigger
                key={`${item.title}-${idx}`}
                action={inferredAction}
                href={item.href || '/gallery'}
                sectionId={item.sectionId}
                modalId={item.modalId}
                className="pt-list-row group flex items-start justify-between gap-4 border border-hairline bg-surface p-6 text-left transition-colors duration-150 hover:border-gold"
              >
                <div>
                  <h3 className="font-serif text-lg font-medium text-heading transition-colors group-hover:text-accent-ink">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                      {item.description}
                    </p>
                  )}
                </div>
                <ArrowRightIcon className="mt-1 shrink-0 text-gold-ink transition-transform duration-150 ease-showroom group-hover:translate-x-1 group-hover:text-accent-ink" />
              </ActionTrigger>
            );
          })}
        </div>
      </div>
    </section>
  );
};
