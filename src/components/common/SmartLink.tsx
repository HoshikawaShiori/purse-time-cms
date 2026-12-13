import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { isExternalUrl, sanitizeUrl } from '../../utils/url';

interface SmartLinkProps extends Omit<LinkProps, 'to'> {
  href: string;
}

/**
 * Renders an internal React Router <Link> or a sanitized external <a>.
 */
export const SmartLink: React.FC<SmartLinkProps> = ({ href, children, ...rest }) => {
  const safeHref = sanitizeUrl(href, '/');

  if (isExternalUrl(safeHref) || safeHref.startsWith('#')) {
    return (
      <a
        href={safeHref}
        rel={safeHref.startsWith('http') ? 'noopener noreferrer' : undefined}
        target={safeHref.startsWith('http') ? '_blank' : undefined}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {children}
      </a>
    );
  }

  return (
    <Link to={safeHref} {...rest}>
      {children}
    </Link>
  );
};
