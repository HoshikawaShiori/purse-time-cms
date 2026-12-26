import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import { renderCustomElementTemplate } from '../../utils/customTemplateEngine';

import { scrollToSectionOrNavigate } from '../../utils/actionNavigation';

interface CustomHtmlSlotProps {
  html: string;
  title?: string;
  className?: string;
  /** Disable link navigation & inquiry modal triggers (for Admin live previews). */
  previewOnly?: boolean;
  /** Optional callback triggered by any element with `data-cms-close-menu`. */
  onCloseMenu?: () => void;
}

/**
 * Safely renders custom HTML templates for global shell slots (Header, Side Menu, Footer)
 * or reusable blocks using DOMPurify via `renderCustomElementTemplate`, wiring delegated
 * inquiry (`data-cms-inquire`), menu close (`data-cms-close-menu`), and internal link clicks.
 */
export const CustomHtmlSlot: React.FC<CustomHtmlSlotProps> = ({
  html,
  title,
  className,
  previewOnly = false,
  onCloseMenu,
}) => {
  const { openInquiry, openModal } = useShowroom();
  const navigate = useNavigate();

  const rendered = useMemo(
    () => renderCustomElementTemplate(html, { sectionTitle: title }),
    [html, title]
  );

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const closeBtn = target.closest<HTMLElement>('[data-cms-close-menu]');
    if (closeBtn) {
      e.preventDefault();
      if (!previewOnly) onCloseMenu?.();
      return;
    }

    const modalBtn = target.closest<HTMLElement>('[data-cms-modal]');
    if (modalBtn) {
      e.preventDefault();
      const id = modalBtn.getAttribute('data-cms-modal') || '';
      if (!previewOnly && id) {
        onCloseMenu?.();
        openModal(id);
      }
      return;
    }

    const scrollBtn = target.closest<HTMLElement>('[data-cms-scroll]');
    if (scrollBtn) {
      e.preventDefault();
      const sectionId = scrollBtn.getAttribute('data-cms-scroll') || '';
      if (!previewOnly && sectionId) {
        onCloseMenu?.();
        scrollToSectionOrNavigate(
          sectionId,
          undefined,
          e.currentTarget.ownerDocument ?? document,
          navigate,
          typeof window !== 'undefined' ? window.location.pathname : '/'
        );
      }
      return;
    }

    const inquireBtn = target.closest<HTMLElement>('[data-cms-inquire]');
    if (inquireBtn) {
      e.preventDefault();
      if (!previewOnly) {
        onCloseMenu?.();
        openInquiry(null);
      }
      return;
    }

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (link) {
      const href = link.getAttribute('href') || '';
      if (previewOnly) {
        e.preventDefault();
        return;
      }
      if (href.startsWith('/') && !href.startsWith('//')) {
        e.preventDefault();
        onCloseMenu?.();
        navigate(href);
      }
    }
  };

  return (
    <div
      className={className}
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
};
