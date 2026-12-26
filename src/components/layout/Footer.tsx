import React from 'react';
import { useShowroom } from '../../context/ShowroomContext';
import type { EffectiveFooterConfig } from '../../shared/resolvePageShell';
import { sanitizeUrl } from '../../utils/url';
import { ActionTrigger } from '../common/ActionTrigger';
import { BrandHeadingText } from '../common/BrandHeadingText';
import { CustomHtmlSlot } from '../common/CustomHtmlSlot';
import { MediaImg } from '../common/MediaImg';
import { SmartLink } from '../common/SmartLink';

interface FooterProps {
  overrideConfig?: EffectiveFooterConfig | null;
  onOpenInquiryOverride?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ overrideConfig, onOpenInquiryOverride }) => {
  const { navigation, siteSettings, footerOverride: ctxFooterOverride, openInquiry } = useShowroom();
  const footerOverride = overrideConfig !== undefined ? overrideConfig : ctxFooterOverride;
  const triggerInquiry = onOpenInquiryOverride ?? (() => openInquiry(null));
  if (footerOverride && !footerOverride.visible) {
    return null;
  }

  if (footerOverride?.isCustomHtml && footerOverride.customHtml) {
    return (
      <footer className="pt-site-footer pt-section">
        <CustomHtmlSlot
          html={footerOverride.customHtml}
          title={footerOverride.brandName ?? siteSettings?.brandName ?? 'Purse TIME'}
        />
      </footer>
    );
  }
  const brandName = footerOverride?.brandName ?? siteSettings?.brandName ?? 'Purse TIME';
  const defaultWhiteLogo = siteSettings?.logos.white ?? '/assets/logo/purse-time-logo-white-512.png';
  const logoCfg = footerOverride?.logo;
  const logoMode = logoCfg?.mode ?? 'site_default';
  const showBrandText = logoCfg?.showBrandText ?? true;
  const logoHref = logoCfg?.logoHref?.trim() || '/';
  const logoAlt = logoCfg?.logoAlt?.trim() || brandName;
  const customLogo = sanitizeUrl(logoCfg?.logoUrl || '', '');
  const resolvedLogoSrc = logoMode === 'custom_image' && customLogo ? customLogo : defaultWhiteLogo;

  const footerTagline =
    footerOverride?.footerTagline ??
    siteSettings?.footerTagline ??
    'Handbag showroom and direct email inquiries';
  const footerGroups = footerOverride?.footerGroups ?? navigation?.footerGroups ?? [];
  const copyright = footerOverride?.copyright ?? siteSettings?.copyright ?? '© 2026 Purse TIME';
  const disclaimer =
    footerOverride?.disclaimer ??
    siteSettings?.disclaimer ??
    'All brand names belong to their respective owners.';

  return (
    <footer className="pt-site-footer pt-section border-t border-night-line bg-night pt-16 text-night-ink">
      <div className="pt-container mx-auto grid w-full max-w-[1304px] grid-cols-2 gap-8 px-6 pb-12 md:grid-cols-[2fr_1fr_1fr] md:gap-12 md:px-8">
        <div className="pt-footer-brand col-span-2 md:col-span-1">
          {logoMode !== 'hidden' && (
            <SmartLink
              href={logoHref}
              aria-label={`${logoAlt}, back to showroom`}
              className="pt-footer-logo group inline-flex items-center gap-4"
            >
              {logoMode !== 'text_only' && (
                <MediaImg
                  src={resolvedLogoSrc}
                  alt={logoAlt}
                  width={512}
                  height={512}
                  className="h-20 w-20 shrink-0 object-contain md:h-24 md:w-24"
                />
              )}
              {(logoMode === 'text_only' || showBrandText) && (
                <span className="font-script text-4xl leading-none font-normal text-night-ink transition-colors duration-150 ease-showroom group-hover:text-gold-soft md:text-[2.75rem]">
                  <BrandHeadingText text={brandName} />
                </span>
              )}
            </SmartLink>
          )}
          {footerTagline && (
            <p className={`pt-footer-tagline ${logoMode !== 'hidden' ? 'mt-4' : ''} max-w-[32ch] text-sm text-night-ink-2`}>
              {footerTagline}
            </p>
          )}
        </div>

        {footerGroups.map((group) => {
          const headingId = `footer-${group.heading.toLowerCase().replace(/\s+/g, '-')}`;
          return (
            <nav key={group.heading} aria-labelledby={headingId} className="pt-footer-group">
              <h2 className="pt-footer-heading mb-3 font-serif text-sm font-medium text-gold-soft" id={headingId}>
                {group.heading}
              </h2>
              <ul role="list">
                {group.links.map((link, lIdx) => (
                  <li key={`${link.label}-${lIdx}`}>
                    <ActionTrigger
                      action={link.action}
                      href={link.href}
                      targetBlank={link.targetBlank}
                      sectionId={link.sectionId}
                      modalId={link.modalId}
                      onOpenInquiryOverride={triggerInquiry}
                      className="pt-footer-link inline-flex min-h-10 items-center text-[0.9375rem] font-normal text-night-ink-2 transition-colors duration-150 ease-showroom hover:text-white"
                    >
                      {link.label}
                    </ActionTrigger>
                    {link.children && link.children.length > 0 && (
                      <ul role="list" className="mb-2 ml-3 border-l border-night-line pl-3">
                        {link.children.map((sub, sIdx) => (
                          <li key={`${sub.label}-${sIdx}`}>
                            <ActionTrigger
                              action={sub.action}
                              href={sub.href}
                              targetBlank={sub.targetBlank}
                              sectionId={sub.sectionId}
                              modalId={sub.modalId}
                              onOpenInquiryOverride={triggerInquiry}
                              className="inline-flex min-h-8 items-center text-xs text-night-ink-2/85 hover:text-white"
                            >
                              {sub.label}
                            </ActionTrigger>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          );
        })}
      </div>

      <div className="pt-footer-bottom mx-auto flex w-full max-w-[1304px] flex-wrap items-center justify-between gap-4 border-t border-night-line px-6 py-6 text-xs text-night-ink-2 md:px-8">
        <p>{copyright}</p>
        <p>{disclaimer}</p>
      </div>
    </footer>
  );
};
