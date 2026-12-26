import React from 'react';
import { isRichHtml, sanitizeRichHtml } from '../../utils/sanitizeHtml';

interface RichProseProps {
  value?: string;
  className?: string;
  id?: string;
  'aria-live'?: 'off' | 'polite' | 'assertive';
}

/**
 * Renders either plain CMS text or sanitized TipTap WYSIWYG HTML cleanly.
 * Automatically parses HTML produced by the WYSIWYG editor so formatting tags
 * (`<p>`, `<strong>`, `<em>`, `<u>`, `<ul>`, `<ol>`, `<blockquote>`, `<a>`, headings)
 * render as rich HTML instead of literal tag strings.
 */
export const RichProse: React.FC<RichProseProps> = ({
  value,
  className,
  id,
  'aria-live': ariaLive,
}) => {
  if (!value) return null;
  if (isRichHtml(value)) {
    return (
      <div
        id={id}
        aria-live={ariaLive}
        className={className ? `rich-prose ${className}` : 'rich-prose'}
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(value) }}
      />
    );
  }
  return (
    <p id={id} aria-live={ariaLive} className={className}>
      {value}
    </p>
  );
};
