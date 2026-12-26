import React from 'react';
import type { ActionBehavior } from '../../../types/site';
import { ActionTrigger } from '../../common/ActionTrigger';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface JumpLinkItem {
  label: string;
  href?: string;
  sectionId?: string;
  modalId?: string;
  action?: ActionBehavior;
}

interface QuickJumpBarContent extends Record<string, unknown> {
  label?: string;
  links: JumpLinkItem[];
}

interface QuickJumpBarSettings extends Record<string, unknown> {
  anchorId?: string;
  sticky?: boolean;
}

/**
 * Compact horizontal navigation strip for jumping to page sections, related pages,
 * or opening managed modals cleanly without cluttering the top header.
 */
export const QuickJumpBarSection: React.FC<
  SectionComponentProps<QuickJumpBarContent, QuickJumpBarSettings>
> = ({ content, settings }) => {
  const links = Array.isArray(content.links) ? content.links : [];
  const sticky = Boolean(settings?.sticky);

  return (
    <nav
      id={settings?.anchorId || undefined}
      aria-label={content.label || 'On this page'}
      className={`pt-jump-bar pt-section border-y border-hairline bg-surface/95 backdrop-blur-xs ${
        sticky ? 'sticky top-[var(--nav-h)] z-30' : ''
      }`}
    >
      <div className="pt-container mx-auto flex w-full max-w-[1304px] items-center gap-6 overflow-x-auto px-6 py-3.5 no-scrollbar md:px-8">
        {content.label && (
          <span className="shrink-0 font-sans text-xs font-medium text-ink-3">
            {content.label}
          </span>
        )}
        <div className="flex items-center gap-2 sm:gap-3">
          {links.map((item, idx) => {
            const inferredAction: ActionBehavior =
              item.action ??
              (item.modalId
                ? 'open_modal'
                : item.sectionId || item.href?.startsWith('#')
                  ? 'scroll_section'
                  : 'navigate');
            return (
              <ActionTrigger
                key={`${item.label}-${idx}`}
                action={inferredAction}
                href={item.href}
                sectionId={item.sectionId}
                modalId={item.modalId}
                className="pt-jump-link inline-flex min-h-9 shrink-0 items-center border border-hairline bg-bg px-3.5 font-sans text-xs font-medium text-heading transition-colors hover:border-gold hover:text-accent-ink"
              >
                {item.label}
              </ActionTrigger>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
