import React from 'react';
import { useShowroom } from '../../context/ShowroomContext';
import { SmartLink } from '../common/SmartLink';

export const Footer: React.FC = () => {
  const { navigation, siteSettings, openInquiry } = useShowroom();
  const brandName = siteSettings?.brandName ?? 'Purse TIME';
  const whiteLogo = siteSettings?.logos.white ?? '/assets/logo/purse-time-logo-white-512.png';

  return (
    <footer className="border-t border-night-line bg-night pt-16 text-night-ink">
      <div className="mx-auto grid w-full max-w-[1304px] grid-cols-2 gap-8 px-6 pb-12 md:grid-cols-[2fr_1fr_1fr] md:gap-12 md:px-8">
        <div className="col-span-2 md:col-span-1">
          <SmartLink
            href="/"
            aria-label={`${brandName}, back to showroom`}
            className="inline-block h-16 w-16"
          >
            <img src={whiteLogo} alt={brandName} width={512} height={512} className="h-full w-full object-contain" />
          </SmartLink>
          <p className="mt-4 text-sm text-night-ink-2">
            {siteSettings?.footerTagline ?? 'Handbag showroom and inquiries'}
          </p>
        </div>

        {(navigation?.footerGroups ?? []).map((group) => {
          const headingId = `footer-${group.heading.toLowerCase().replace(/\s+/g, '-')}`;
          return (
            <nav key={group.heading} aria-labelledby={headingId}>
              <h2 className="mb-3 font-serif text-sm font-medium text-gold-soft" id={headingId}>
                {group.heading}
              </h2>
              <ul role="list">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.action === 'open_inquiry' ? (
                      <button
                        type="button"
                        onClick={() => openInquiry(null)}
                        className="inline-flex min-h-10 cursor-pointer items-center text-[0.9375rem] font-normal text-night-ink-2 transition-colors duration-150 ease-showroom hover:text-white"
                      >
                        {link.label}
                      </button>
                    ) : (
                      <SmartLink
                        href={link.href}
                        className="inline-flex min-h-10 items-center text-[0.9375rem] font-normal text-night-ink-2 transition-colors duration-150 ease-showroom hover:text-white"
                      >
                        {link.label}
                      </SmartLink>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          );
        })}
      </div>

      <div className="mx-auto flex w-full max-w-[1304px] flex-wrap items-center justify-between gap-4 border-t border-night-line px-6 py-6 text-xs text-night-ink-2 md:px-8">
        <p>{siteSettings?.copyright ?? '© 2026 Purse TIME'}</p>
        <p>{siteSettings?.disclaimer ?? 'Brand names belong to their respective houses'}</p>
      </div>
    </footer>
  );
};
