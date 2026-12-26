import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import type { EffectiveHeaderConfig } from '../../shared/resolvePageShell';
import type { NavLinkItem } from '../../types/site';
import { sanitizeUrl } from '../../utils/url';
import { ActionTrigger } from '../common/ActionTrigger';
import { BrandHeadingText } from '../common/BrandHeadingText';
import { CustomHtmlSlot } from '../common/CustomHtmlSlot';
import { MediaImg } from '../common/MediaImg';
import { SmartLink } from '../common/SmartLink';

interface HeaderProps {
  pageVariant: 'home' | 'inner';
  overrideConfig?: EffectiveHeaderConfig | null;
  menuVisibleOverride?: boolean;
  forceFloating?: boolean;
  staticPosition?: boolean;
  onOpenMenuOverride?: () => void;
  onOpenInquiryOverride?: () => void;
  onSelectPreview?: () => void;
}

interface HeaderNavItemProps {
  item: NavLinkItem;
  idKey: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
  onCloseAll: () => void;
  alignRight?: boolean;
  linkClass: string;
  isCurrentLink: (href: string, spyTarget?: string) => 'page' | 'location' | undefined;
  onOpenInquiry: () => void;
}

const HeaderNavItem: React.FC<HeaderNavItemProps> = ({
  item,
  idKey,
  isOpen,
  onToggle,
  onCloseAll,
  alignRight = false,
  linkClass,
  isCurrentLink,
  onOpenInquiry,
}) => {
  const hasChildren = Boolean(item.children && item.children.length > 0);

  if (!hasChildren) {
    return (
      <ActionTrigger
        action={item.action}
        href={item.href}
        targetBlank={item.targetBlank}
        sectionId={item.sectionId}
        modalId={item.modalId}
        onAfterTrigger={onCloseAll}
        onOpenInquiryOverride={onOpenInquiry}
        className={linkClass}
        aria-current={isCurrentLink(item.href, item.spyTarget)}
      >
        {item.label}
      </ActionTrigger>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => onToggle(idKey)}
        className={`${linkClass} cursor-pointer gap-1.5`}
      >
        <span>{item.label}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 transition-transform duration-150 ease-showroom ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={`${item.label} submenu`}
          className={`pt-nav-dropdown absolute top-full z-50 mt-2 min-w-56 border border-gold/40 bg-surface py-2 text-ink shadow-[0_14px_32px_rgba(0,0,0,0.14)] ${
            alignRight ? 'right-0' : 'left-0'
          }`}
        >
          {item.children!.map((child, idx) => {
            const nested = child.children && child.children.length > 0;
            return (
              <div key={`${child.label}-${idx}`} role="none">
                <ActionTrigger
                  action={child.action}
                  href={child.href}
                  targetBlank={child.targetBlank}
                  sectionId={child.sectionId}
                  modalId={child.modalId}
                  role="menuitem"
                  onAfterTrigger={onCloseAll}
                  onOpenInquiryOverride={onOpenInquiry}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm text-ink transition-colors hover:bg-subtle hover:text-accent-ink"
                >
                  <span>{child.label}</span>
                  {child.badge && (
                    <span className="text-[11px] text-gold-ink">{child.badge}</span>
                  )}
                </ActionTrigger>

                {nested && (
                  <div className="ml-4 border-l border-gold/30 py-1 pl-2">
                    {child.children!.map((sub, subIdx) => (
                      <ActionTrigger
                        key={`${sub.label}-${subIdx}`}
                        action={sub.action}
                        href={sub.href}
                        targetBlank={sub.targetBlank}
                        sectionId={sub.sectionId}
                        modalId={sub.modalId}
                        role="menuitem"
                        onAfterTrigger={onCloseAll}
                        onOpenInquiryOverride={onOpenInquiry}
                        className="block w-full px-3 py-1.5 text-left text-xs text-ink-2 hover:text-accent-ink"
                      >
                        {sub.label}
                      </ActionTrigger>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const Header: React.FC<HeaderProps> = ({
  pageVariant,
  overrideConfig,
  menuVisibleOverride,
  forceFloating,
  staticPosition = false,
  onOpenMenuOverride,
  onOpenInquiryOverride,
}) => {
  const {
    navigation,
    siteSettings,
    headerOverride: ctxHeaderOverride,
    menuOverride,
    navModalOpen,
    openNavModal,
    openInquiry,
    activeSpyId,
  } = useShowroom();
  const headerOverride = overrideConfig !== undefined ? overrideConfig : ctxHeaderOverride;
  const triggerInquiry = onOpenInquiryOverride ?? (() => openInquiry(null));
  const triggerMenu = onOpenMenuOverride ?? openNavModal;
  const location = useLocation();
  const headerRef = useRef<HTMLElement | null>(null);
  const [scrolledFloating, setScrolledFloating] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const isFloating = typeof forceFloating === 'boolean' ? forceFloating : scrolledFloating;

  useEffect(() => {
    if (typeof forceFloating === 'boolean' || staticPosition) return;
    const doc = headerRef.current?.ownerDocument ?? document;
    const win = doc.defaultView ?? window;
    const threshold = pageVariant === 'inner' ? 36 : 48;
    const onScroll = () => setScrolledFloating(win.scrollY > threshold);
    win.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => win.removeEventListener('scroll', onScroll);
  }, [pageVariant, forceFloating, staticPosition]);

  /* Close dropdown on route change, Escape, or outside click */
  useEffect(() => {
    setOpenDropdown(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!openDropdown) return;
    const doc = headerRef.current?.ownerDocument ?? document;
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    doc.addEventListener('mousedown', onPointerDown);
    doc.addEventListener('keydown', onKeyDown);
    return () => {
      doc.removeEventListener('mousedown', onPointerDown);
      doc.removeEventListener('keydown', onKeyDown);
    };
  }, [openDropdown]);

  const isCurrentLink = (href: string, spyTarget?: string): 'page' | 'location' | undefined => {
    if (spyTarget && location.pathname === '/' && activeSpyId === spyTarget) {
      return 'location';
    }
    if (href === location.pathname) {
      return 'page';
    }
    if (href === '/gallery' && location.pathname.startsWith('/gallery')) {
      return 'page';
    }
    return undefined;
  };

  if (headerOverride && !headerOverride.visible) {
    return null;
  }

  if (headerOverride?.isCustomHtml && headerOverride.customHtml) {
    return (
      <header
        ref={headerRef}
        id="siteHeader"
        className={`pt-site-header z-100 ${staticPosition ? 'relative' : 'fixed inset-x-0 top-0'}`}
      >
        <CustomHtmlSlot
          html={headerOverride.customHtml}
          title={headerOverride.brandName ?? siteSettings?.brandName ?? 'Purse TIME'}
          previewOnly={staticPosition}
        />
      </header>
    );
  }

  const siteLogos = siteSettings?.logos ?? {
    black: '/assets/logo/purse-time-logo-black-512.png',
    white: '/assets/logo/purse-time-logo-white-512.png',
    color: '/assets/logo/purse-time-logo-color-512.png',
  };
  const brandName = headerOverride?.brandName ?? siteSettings?.brandName ?? 'Purse TIME';
  const logoCfg = headerOverride?.logo;
  const logoMode = logoCfg?.mode ?? 'site_default';
  const logoAlt = logoCfg?.logoAlt?.trim() || brandName;
  const logoHref = logoCfg?.logoHref?.trim() || (pageVariant === 'home' ? '#top' : '/');

  const customPrimary = sanitizeUrl(logoCfg?.logoUrl || '', '');
  const customDark = sanitizeUrl(logoCfg?.logoDarkUrl || '', '') || customPrimary;
  const customScroll = sanitizeUrl(logoCfg?.logoScrollUrl || '', '') || customPrimary;

  const effectiveLightLogo =
    logoMode === 'custom_image' && customPrimary ? customPrimary : siteLogos.black;
  const effectiveDarkLogo =
    logoMode === 'custom_image' && customDark ? customDark : siteLogos.white;
  const effectiveScrollLogo =
    logoMode === 'custom_image' && customScroll ? customScroll : siteLogos.color;

  const topStartLinks = headerOverride?.topStart ?? navigation?.topStart ?? [];
  const topEndLinks = headerOverride?.topEnd ?? navigation?.topEnd ?? [];
  const menuVisible =
    typeof menuVisibleOverride === 'boolean'
      ? menuVisibleOverride
      : menuOverride
        ? menuOverride.visible
        : true;
  const showMenuButton = (headerOverride?.showMenuButton ?? true) && menuVisible;

  const headerColorClass = pageVariant === 'inner' ? 'text-ink' : 'text-hero-ink';

  const linkClass = `pt-nav-link relative inline-flex min-h-11 items-center text-[0.9375rem] font-normal tracking-[0.01em] after:absolute after:inset-x-0 after:bottom-2 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-rose after:transition-transform after:duration-200 after:ease-showroom hover:after:scale-x-100 aria-[current=location]:after:scale-x-100 aria-[current=page]:after:scale-x-100 ${
    isFloating ? 'text-navy hover:text-rose' : ''
  }`;

  const toggleDropdown = (id: string) =>
    setOpenDropdown((prev) => (prev === id ? null : id));

  return (
    <header
      ref={headerRef}
      id="siteHeader"
      className={`pt-site-header z-100 px-6 pt-2 md:px-8 md:pt-4 ${
        staticPosition ? 'relative' : 'fixed inset-x-0 top-0'
      } ${headerColorClass}`}
    >
      {/* ONLY rounded element on the entire site: rounded-[20px] */}
      <nav
        aria-label="Main"
        className={`pt-nav mx-auto grid max-w-[1240px] grid-cols-[44px_1fr_44px] items-center rounded-[20px] border transition-[background-color,border-color,box-shadow,transform,color] duration-150 ease-showroom md:grid-cols-[1fr_auto_1fr] ${
          isFloating
            ? 'h-16 -translate-y-1 border-gold/35 bg-[#FAF8F5]/95 px-4 text-navy shadow-[0_8px_24px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur-md md:h-20 md:px-8'
            : 'h-[72px] border-transparent px-0 md:h-24'
        }`}
      >
        <div className="pt-nav-links hidden items-center gap-8 md:flex">
          {topStartLinks.map((item, idx) => (
            <HeaderNavItem
              key={`start-${item.label}-${idx}`}
              idKey={`start-${idx}`}
              item={item}
              isOpen={openDropdown === `start-${idx}`}
              onToggle={toggleDropdown}
              onCloseAll={() => setOpenDropdown(null)}
              linkClass={linkClass}
              isCurrentLink={isCurrentLink}
              onOpenInquiry={triggerInquiry}
            />
          ))}
        </div>

        {/* Center Brand / Logo Slot with configurable Logo Handling */}
        {logoMode === 'hidden' ? (
          <span className="col-start-2 md:col-start-auto" aria-hidden="true" />
        ) : logoMode === 'text_only' ? (
          <SmartLink
            href={logoHref}
            aria-label={`${brandName}, back to home`}
            className={`pt-nav-logo col-start-2 inline-flex min-h-11 items-center justify-center justify-self-center font-script text-3xl leading-none font-normal transition-colors duration-150 ease-showroom hover:text-rose md:col-start-auto md:text-[2.25rem] ${
              isFloating ? 'text-navy' : ''
            }`}
          >
            <BrandHeadingText text={brandName} />
          </SmartLink>
        ) : (
          <SmartLink
            href={logoHref}
            aria-label={`${logoAlt}, back to showroom`}
            className={`pt-nav-logo relative col-start-2 grid h-14 w-14 place-items-center justify-self-center transition-transform duration-200 ease-showroom md:col-start-auto md:h-[88px] md:w-[88px] ${
              isFloating ? 'scale-[0.82] md:scale-[0.78]' : 'scale-100'
            }`}
          >
            <MediaImg
              src={effectiveLightLogo}
              alt={logoAlt}
              width={512}
              height={512}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-showroom ${
                isFloating ? 'opacity-0' : 'logo-unscrolled-light'
              }`}
            />
            <MediaImg
              src={effectiveDarkLogo}
              alt=""
              aria-hidden="true"
              width={512}
              height={512}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-showroom ${
                isFloating ? 'opacity-0' : 'logo-unscrolled-dark'
              }`}
            />
            <MediaImg
              src={effectiveScrollLogo}
              alt=""
              aria-hidden="true"
              width={512}
              height={512}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-showroom ${
                isFloating ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </SmartLink>
        )}

        <div className="col-start-3 flex items-center justify-end justify-self-end gap-0 md:col-start-auto md:justify-self-auto md:gap-8">
          <div className="pt-nav-links hidden items-center gap-8 md:flex">
            {topEndLinks.map((item, idx) => (
              <HeaderNavItem
                key={`end-${item.label}-${idx}`}
                idKey={`end-${idx}`}
                item={item}
                isOpen={openDropdown === `end-${idx}`}
                onToggle={toggleDropdown}
                onCloseAll={() => setOpenDropdown(null)}
                alignRight
                linkClass={linkClass}
                isCurrentLink={isCurrentLink}
                onOpenInquiry={triggerInquiry}
              />
            ))}
          </div>

          {showMenuButton && (
            <button
              id="menuToggle"
              type="button"
              aria-expanded={navModalOpen}
              aria-controls="navModal"
              aria-label="Open navigation menu"
              onClick={() => {
                setOpenDropdown(null);
                triggerMenu();
              }}
              className={`pt-nav-menu-btn inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 transition-colors duration-150 ease-showroom hover:text-rose md:px-2 ${
                isFloating ? 'text-navy' : 'text-current'
              }`}
            >
              <span className="grid gap-1.5" aria-hidden="true">
                <span className="block h-[1.5px] w-5 bg-current" />
                <span className="block h-[1.5px] w-5 bg-current" />
              </span>
              <span className="hidden text-sm font-medium tracking-[0.01em] md:inline">Menu</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
};
