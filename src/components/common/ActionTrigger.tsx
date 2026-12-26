import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import type { ActionBehavior } from '../../types/site';
import { resolveSectionAnchor, scrollToSectionOrNavigate } from '../../utils/actionNavigation';
import { sanitizeUrl } from '../../utils/url';
import { SmartLink } from './SmartLink';

export interface ActionTriggerProps {
  action?: ActionBehavior | 'link';
  href?: string;
  targetBlank?: boolean;
  sectionId?: string;
  modalId?: string;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  role?: string;
  'aria-current'?: 'page' | 'location' | undefined;
  'aria-label'?: string;
  /** Optional callback fired before/after executing the action (e.g. close dropdown/menu). */
  onAfterTrigger?: () => void;
  /** Optional preview override when triggering a modal or inquiry inside editor previews. */
  onOpenModalOverride?: (modalId: string) => void;
  onOpenInquiryOverride?: () => void;
  children: React.ReactNode;
}

/**
 * Unified button/link trigger used across Header, Footer, Side Menu, Modals, and CMS Sections.
 * Supports:
 * - `navigate` / `link` (default): internal SPA route or external URL (with optional `targetBlank`)
 * - `scroll_section`: smooth-scrolls to a section anchor ID on the current or home page
 * - `open_modal`: opens any managed CMS Modal (or built-in Inquiry Modal when `modalId === 'inquiry'`)
 * - `open_inquiry`: opens the built-in Purse TIME Contact / Inquiry modal
 */
export const ActionTrigger: React.FC<ActionTriggerProps> = ({
  action,
  href,
  targetBlank,
  sectionId,
  modalId,
  className,
  style,
  id,
  role,
  'aria-current': ariaCurrent,
  'aria-label': ariaLabel,
  onAfterTrigger,
  onOpenModalOverride,
  onOpenInquiryOverride,
  children,
}) => {
  const { openInquiry, openModal } = useShowroom();
  const navigate = useNavigate();
  const location = useLocation();

  const effectiveAction: ActionBehavior =
    action === 'open_inquiry'
      ? 'open_inquiry'
      : action === 'open_modal'
        ? 'open_modal'
        : action === 'scroll_section'
          ? 'scroll_section'
          : 'navigate';

  if (effectiveAction === 'open_inquiry') {
    return (
      <button
        type="button"
        id={id}
        role={role}
        aria-label={ariaLabel}
        style={style}
        onClick={() => {
          onAfterTrigger?.();
          if (onOpenInquiryOverride) onOpenInquiryOverride();
          else openInquiry(null);
        }}
        className={`${className ?? ''} cursor-pointer`}
      >
        {children}
      </button>
    );
  }

  if (effectiveAction === 'open_modal') {
    const targetModal = (modalId ?? '').trim() || 'inquiry';
    return (
      <button
        type="button"
        id={id}
        role={role}
        aria-label={ariaLabel}
        style={style}
        onClick={() => {
          onAfterTrigger?.();
          if (targetModal === 'inquiry' || targetModal === 'built-in-inquiry') {
            if (onOpenInquiryOverride) onOpenInquiryOverride();
            else openInquiry(null);
            return;
          }
          if (onOpenModalOverride) onOpenModalOverride(targetModal);
          else openModal(targetModal);
        }}
        className={`${className ?? ''} cursor-pointer`}
      >
        {children}
      </button>
    );
  }

  if (effectiveAction === 'scroll_section') {
    const anchor = resolveSectionAnchor(sectionId, href) || 'top';
    return (
      <button
        type="button"
        id={id}
        role={role}
        aria-label={ariaLabel}
        style={style}
        onClick={(e) => {
          onAfterTrigger?.();
          const doc = e.currentTarget.ownerDocument ?? document;
          scrollToSectionOrNavigate(anchor, href, doc, navigate, location.pathname);
        }}
        className={`${className ?? ''} cursor-pointer`}
      >
        {children}
      </button>
    );
  }

  const safeHref = sanitizeUrl(href || '/', '/');
  if (targetBlank) {
    return (
      <a
        id={id}
        role={role}
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-current={ariaCurrent}
        aria-label={ariaLabel}
        style={style}
        onClick={() => onAfterTrigger?.()}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <SmartLink
      id={id}
      role={role}
      href={safeHref}
      aria-current={ariaCurrent}
      aria-label={ariaLabel}
      style={style}
      onClick={() => onAfterTrigger?.()}
      className={className}
    >
      {children}
    </SmartLink>
  );
};
