import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import {
  getDrawerWidthClass,
  getPrimaryLinkFontClass,
  resolveMenuPalette,
  type ResolvedMenuPalette,
} from '../../shared/menuTheme';
import type { EffectiveMenuConfig } from '../../shared/resolvePageShell';
import type { NavLinkItem } from '../../types/site';
import { sanitizeUrl } from '../../utils/url';
import { ActionTrigger } from '../common/ActionTrigger';
import { BrandHeadingText } from '../common/BrandHeadingText';
import { CustomHtmlSlot } from '../common/CustomHtmlSlot';
import { CloseIcon } from '../common/Icons';
import { MediaImg } from '../common/MediaImg';
import { RichProse } from '../common/RichProse';
import { SmartLink } from '../common/SmartLink';

interface MenuLinkNodeProps {
  item: NavLinkItem;
  nodeKey: string;
  depth: number;
  expandedKeys: Record<string, boolean>;
  onToggleExpand: (key: string) => void;
  palette: ResolvedMenuPalette;
  primaryFontClass: string;
  centered: boolean;
  currentPath: string;
  onClose: () => void;
  onInquiry: () => void;
}

const MenuLinkNode: React.FC<MenuLinkNodeProps> = ({
  item,
  nodeKey,
  depth,
  expandedKeys,
  onToggleExpand,
  palette,
  primaryFontClass,
  centered,
  currentPath,
  onClose,
  onInquiry,
}) => {
  const hasChildren = Boolean(item.children && item.children.length > 0);
  const isExpanded = Boolean(expandedKeys[nodeKey]);
  const isTop = depth === 0;

  const baseCls = isTop
    ? `pt-menu-link inline-flex items-center gap-3 py-1.5 leading-[1.08] transition-transform duration-150 ease-showroom hover:translate-x-1 ${primaryFontClass}`
    : 'pt-menu-link inline-flex min-h-9 items-center gap-2 py-1 font-serif text-[0.95rem] transition-opacity duration-150 hover:opacity-100';

  if (hasChildren) {
    return (
      <div className={centered ? 'flex flex-col items-center' : ''}>
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => onToggleExpand(nodeKey)}
          style={{ color: isTop ? palette.text : palette.muted }}
          className={`${baseCls} cursor-pointer text-left`}
        >
          <span>{item.label}</span>
          {item.badge && (
            <span
              className="border px-1.5 py-0.5 font-sans text-[10px] tracking-normal uppercase"
              style={{ borderColor: palette.border, color: palette.accent }}
            >
              {item.badge}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            style={{ color: palette.accent }}
            className={`shrink-0 transition-transform duration-200 ease-showroom ${
              isTop ? 'h-5 w-5' : 'h-4 w-4'
            } ${isExpanded ? 'rotate-180' : ''}`}
          />
        </button>

        {isExpanded && (
          <div
            className={`mt-1 mb-2 grid gap-0.5 ${
              centered ? 'items-center text-center' : 'ml-2 border-l pl-4'
            }`}
            style={{ borderColor: palette.border }}
          >
            {item.children!.map((child, cIdx) => (
              <MenuLinkNode
                key={`${nodeKey}-${cIdx}`}
                nodeKey={`${nodeKey}-${cIdx}`}
                item={child}
                depth={depth + 1}
                expandedKeys={expandedKeys}
                onToggleExpand={onToggleExpand}
                palette={palette}
                primaryFontClass={primaryFontClass}
                centered={centered}
                currentPath={currentPath}
                onClose={onClose}
                onInquiry={onInquiry}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const active = !isTop ? false : currentPath === item.href;

  if (item.action === 'open_inquiry') {
    return (
      <button
        type="button"
        onClick={onInquiry}
        style={{ color: isTop ? palette.text : palette.muted }}
        className={`${baseCls} cursor-pointer text-left`}
      >
        <span>{item.label}</span>
        {item.badge && (
          <span
            className="border px-1.5 py-0.5 font-sans text-[10px] uppercase"
            style={{ borderColor: palette.border, color: palette.accent }}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  }

  return (
    <ActionTrigger
      action={item.action}
      href={item.href}
      targetBlank={item.targetBlank}
      sectionId={item.sectionId}
      modalId={item.modalId}
      aria-current={active ? 'page' : undefined}
      onAfterTrigger={onClose}
      onOpenInquiryOverride={onInquiry}
      style={{ color: active ? palette.accent : isTop ? palette.text : palette.muted }}
      className={baseCls}
    >
      <span>{item.label}</span>
      {item.badge && (
        <span
          className="border px-1.5 py-0.5 font-sans text-[10px] uppercase"
          style={{ borderColor: palette.border, color: palette.accent }}
        >
          {item.badge}
        </span>
      )}
    </ActionTrigger>
  );
};

interface NavModalProps {
  overrideConfig?: EffectiveMenuConfig | null;
  openOverride?: boolean;
  onCloseOverride?: () => void;
  onOpenInquiryOverride?: () => void;
  inlinePreview?: boolean;
}

export const NavModal: React.FC<NavModalProps> = ({
  overrideConfig,
  openOverride,
  onCloseOverride,
  onOpenInquiryOverride,
  inlinePreview = false,
}) => {
  const {
    navigation,
    siteSettings,
    menuOverride: ctxMenuOverride,
    navModalOpen: ctxNavModalOpen,
    closeNavModal: ctxCloseNavModal,
    openInquiry,
  } = useShowroom();
  const menuOverride = overrideConfig !== undefined ? overrideConfig : ctxMenuOverride;
  const navModalOpen = typeof openOverride === 'boolean' ? openOverride : ctxNavModalOpen;
  const closeNavModal = onCloseOverride ?? ctxCloseNavModal;
  const triggerInquiry = onOpenInquiryOverride ?? (() => openInquiry(null));
  const location = useLocation();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  const expandByDefault = menuOverride?.expandNestedByDefault ?? false;
  const primaryLinks = menuOverride?.primaryLinks ?? navigation?.modalPrimary ?? [];
  const groups = menuOverride?.groups ?? navigation?.modalGroups ?? [];

  useEffect(() => {
    if (inlinePreview) {
      if (expandByDefault) {
        const next: Record<string, boolean> = {};
        const markAll = (items: NavLinkItem[], prefix: string) => {
          items.forEach((it, idx) => {
            const k = `${prefix}-${idx}`;
            if (it.children && it.children.length > 0) {
              next[k] = true;
              markAll(it.children, k);
            }
          });
        };
        markAll(primaryLinks, 'p');
        groups.forEach((g, gIdx) => markAll(g.links, `g-${gIdx}`));
        setExpandedKeys(next);
      }
      return;
    }
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (navModalOpen) {
      if (expandByDefault) {
        const next: Record<string, boolean> = {};
        const markAll = (items: NavLinkItem[], prefix: string) => {
          items.forEach((it, idx) => {
            const k = `${prefix}-${idx}`;
            if (it.children && it.children.length > 0) {
              next[k] = true;
              markAll(it.children, k);
            }
          });
        };
        markAll(primaryLinks, 'p');
        groups.forEach((g, gIdx) => markAll(g.links, `g-${gIdx}`));
        setExpandedKeys(next);
      } else {
        setExpandedKeys({});
      }

      if (!dialog.open) {
        dialog.showModal();
        closeBtnRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [navModalOpen, expandByDefault, primaryLinks, groups, inlinePreview]);

  if (menuOverride && !menuOverride.visible) {
    return null;
  }

  const handleClose = () => {
    const doc = dialogRef.current?.ownerDocument ?? document;
    closeNavModal();
    if (!inlinePreview) {
      doc.getElementById('menuToggle')?.focus();
    }
  };

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const palette = resolveMenuPalette({
    themePreset: menuOverride?.themePreset,
    backgroundColor: menuOverride?.backgroundColor,
    textColor: menuOverride?.textColor,
    mutedTextColor: menuOverride?.mutedTextColor,
    accentColor: menuOverride?.accentColor,
  });

  const defaultLogo = palette.isLight
    ? (siteSettings?.logos.black ?? '/assets/logo/purse-time-logo-black-512.png')
    : (siteSettings?.logos.white ?? '/assets/logo/purse-time-logo-white-512.png');

  const brandName = menuOverride?.brandName ?? siteSettings?.brandName ?? 'Purse TIME';
  const logoCfg = menuOverride?.logo;
  const logoMode = logoCfg?.mode ?? 'site_default';
  const showBrandText = logoCfg?.showBrandText ?? true;
  const logoHref = logoCfg?.logoHref?.trim() || '/';
  const logoAlt = logoCfg?.logoAlt?.trim() || brandName;
  const customLogo = sanitizeUrl(logoCfg?.logoUrl || '', '');
  const resolvedLogoSrc = logoMode === 'custom_image' && customLogo ? customLogo : defaultLogo;

  const layoutStyle = menuOverride?.layoutStyle ?? 'fullscreen';
  const isDrawer = layoutStyle === 'drawer_right' || layoutStyle === 'drawer_left';
  const drawerWidthCls = getDrawerWidthClass(menuOverride?.drawerWidth);
  const centered = menuOverride?.menuAlignment === 'center';
  const primaryFontClass = getPrimaryLinkFontClass(menuOverride?.primaryFontStyle, isDrawer);
  const showSecondaryColumn = (menuOverride?.showSecondaryColumn ?? true) && groups.length > 0;
  const showFooterBar = menuOverride?.showFooterBar ?? true;
  const closeLabel = menuOverride?.closeButtonLabel?.trim() || 'Close';
  const introText = menuOverride?.introText;
  const cta = menuOverride?.cta;

  const footerLeft =
    menuOverride?.footerLeft ??
    siteSettings?.modalFooterLeft ??
    'Purse TIME — Multi-brand handbag showroom';
  const footerRight =
    menuOverride?.footerRight ??
    siteSettings?.modalFooterRight ??
    'Direct email replies only · No online checkout';

  const backdropCls =
    menuOverride?.backdropStyle === 'blur'
      ? 'backdrop:bg-black/45 backdrop:backdrop-blur-sm'
      : menuOverride?.backdropStyle === 'subtle'
        ? 'backdrop:bg-black/25'
        : 'backdrop:bg-[#121620]/65';

  const dialogClasses =
    layoutStyle === 'drawer_right'
      ? `nav-modal-anim fixed inset-y-0 right-0 left-auto m-0 ml-auto h-dvh max-h-none w-full ${drawerWidthCls} overflow-y-auto border-0 border-l p-0 shadow-2xl ${backdropCls}`
      : layoutStyle === 'drawer_left'
        ? `nav-modal-anim fixed inset-y-0 left-0 right-auto m-0 mr-auto h-dvh max-h-none w-full ${drawerWidthCls} overflow-y-auto border-0 border-r p-0 shadow-2xl ${backdropCls}`
        : `nav-modal-anim fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto border-0 p-0 ${backdropCls}`;

  if (menuOverride?.isCustomHtml && menuOverride.customHtml) {
    const hasCustomClose = menuOverride.customHtml.includes('data-cms-close-menu');
    if (inlinePreview) {
      return (
        <div
          style={{ backgroundColor: palette.bg, color: palette.text, borderColor: palette.border }}
          className="pt-side-menu relative min-h-full w-full overflow-y-auto"
        >
          <CustomHtmlSlot
            html={menuOverride.customHtml}
            title={brandName}
            previewOnly
          />
        </div>
      );
    }
    return (
      <dialog
        ref={dialogRef}
        id="navModal"
        aria-label="Navigation menu"
        onCancel={(e) => {
          e.preventDefault();
          handleClose();
        }}
        onClick={(e) => {
          if (isDrawer && e.target === e.currentTarget) handleClose();
        }}
        style={{ backgroundColor: palette.bg, color: palette.text, borderColor: palette.border }}
        className={`pt-side-menu ${dialogClasses}`}
      >
        {!hasCustomClose && (
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close navigation menu"
            onClick={handleClose}
            className="pt-menu-close fixed top-4 right-4 z-20 inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/25 bg-[#122A55]/90 px-3 text-xs font-medium text-white hover:bg-rose"
          >
            <span>{closeLabel}</span>
            <CloseIcon />
          </button>
        )}
        <CustomHtmlSlot
          html={menuOverride.customHtml}
          title={brandName}
          onCloseMenu={handleClose}
        />
      </dialog>
    );
  }

  const menuInner = (
      <div
        className={`mx-auto flex min-h-full w-full flex-col px-6 md:px-8 ${
          isDrawer ? '' : 'max-w-[1304px]'
        }`}
      >
        <div
          className="pt-menu-header sticky top-0 z-10 flex items-center justify-between border-b py-4 md:py-5"
          style={{ backgroundColor: palette.bg, borderColor: palette.border }}
        >
          {logoMode !== 'hidden' ? (
            <SmartLink
              href={logoHref}
              aria-label={`${logoAlt} home`}
              onClick={closeNavModal}
              className="pt-menu-logo inline-flex items-center gap-3.5"
            >
              {logoMode !== 'text_only' && (
                <MediaImg
                  src={resolvedLogoSrc}
                  alt={logoAlt}
                  width={512}
                  height={512}
                  className={
                    isDrawer ? 'h-11 w-11 object-contain' : 'h-14 w-14 object-contain md:h-16 md:w-16'
                  }
                />
              )}
              {(logoMode === 'text_only' || showBrandText) && (
                <span
                  style={{ color: palette.text }}
                  className={`font-script leading-none font-normal ${
                    isDrawer ? 'text-2xl md:text-3xl' : 'text-3xl md:text-4xl'
                  }`}
                >
                  <BrandHeadingText text={brandName} />
                </span>
              )}
            </SmartLink>
          ) : (
            <span aria-hidden="true" />
          )}

          <button
            ref={closeBtnRef}
            type="button"
            id="navModalClose"
            aria-label="Close navigation menu"
            onClick={handleClose}
            style={{ borderColor: palette.border, color: palette.text }}
            className="pt-menu-close inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 border px-4 text-sm font-medium transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white"
          >
            <span>{closeLabel}</span>
            <CloseIcon />
          </button>
        </div>

        <div
          className={
            isDrawer || !showSecondaryColumn
              ? `pt-menu-body grid flex-1 content-start gap-8 py-6 ${centered ? 'justify-items-center text-center' : ''}`
              : 'pt-menu-body grid flex-1 grid-cols-1 items-start gap-8 py-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-center md:gap-12 md:py-8 lg:gap-16 lg:py-12'
          }
        >
          <div className={`grid gap-6 ${centered ? 'justify-items-center text-center' : ''}`}>
            {introText && (
              <RichProse
                value={introText}
                className="max-w-[44ch] text-sm leading-relaxed opacity-85"
              />
            )}

            <nav
              className={`pt-menu-primary grid gap-1 ${centered ? 'justify-items-center' : ''}`}
              aria-label="Primary pages"
            >
              {primaryLinks.map((item, idx) => (
                <MenuLinkNode
                  key={`p-${item.label}-${idx}`}
                  nodeKey={`p-${idx}`}
                  item={item}
                  depth={0}
                  expandedKeys={expandedKeys}
                  onToggleExpand={toggleExpand}
                  palette={palette}
                  primaryFontClass={primaryFontClass}
                  centered={centered}
                  currentPath={location.pathname}
                  onClose={closeNavModal}
                  onInquiry={triggerInquiry}
                />
              ))}
            </nav>

            {cta?.enabled && cta.label?.trim() && (
              <div className="pt-2">
                <ActionTrigger
                  action={cta.action ?? 'open_inquiry'}
                  href={cta.href}
                  targetBlank={cta.targetBlank}
                  sectionId={cta.sectionId}
                  modalId={cta.modalId}
                  onAfterTrigger={closeNavModal}
                  onOpenInquiryOverride={triggerInquiry}
                  className="pt-menu-cta inline-flex min-h-12 items-center justify-center bg-rose-deep px-6 text-sm font-medium tracking-[0.01em] text-white transition-colors duration-150 hover:bg-gold-deep"
                >
                  {cta.label}
                </ActionTrigger>
              </div>
            )}
          </div>

          {showSecondaryColumn && (
            <div
              style={{ borderColor: palette.border }}
              className={
                isDrawer
                  ? 'pt-menu-groups grid gap-5 border-t pt-6'
                  : 'pt-menu-groups grid gap-5 border-t pt-6 md:gap-5 md:border-t-0 md:border-l md:pt-0 md:pl-10 lg:gap-6 lg:pl-12'
              }
            >
              {groups.map((group, gIdx) => (
                <div key={`${group.heading}-${gIdx}`}>
                  <h2
                    className="mb-2 font-serif text-sm font-medium"
                    style={{ color: palette.accent }}
                  >
                    {group.heading}
                  </h2>
                  <div className="grid gap-0.5">
                    {group.links.map((link, lIdx) => (
                      <MenuLinkNode
                        key={`g-${gIdx}-${lIdx}`}
                        nodeKey={`g-${gIdx}-${lIdx}`}
                        item={link}
                        depth={1}
                        expandedKeys={expandedKeys}
                        onToggleExpand={toggleExpand}
                        palette={palette}
                        primaryFontClass={primaryFontClass}
                        centered={false}
                        currentPath={location.pathname}
                        onClose={closeNavModal}
                        onInquiry={triggerInquiry}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showFooterBar && (footerLeft || footerRight) && (
          <div
            style={{ borderColor: palette.border, color: palette.muted }}
            className="pt-menu-footer flex flex-wrap items-center justify-between gap-4 border-t py-4 text-xs"
          >
            <p>{footerLeft}</p>
            <p>{footerRight}</p>
          </div>
        )}
      </div>
  );

  if (inlinePreview) {
    return (
      <div
        className={`relative flex min-h-full w-full bg-[#0B172F]/35 ${
          layoutStyle === 'drawer_right'
            ? 'justify-end'
            : layoutStyle === 'drawer_left'
              ? 'justify-start'
              : ''
        }`}
      >
        <div
          style={{
            backgroundColor: palette.bg,
            color: palette.text,
            borderColor: palette.border,
          }}
          className={`pt-side-menu flex min-h-full w-full flex-col overflow-y-auto ${
            isDrawer ? `${drawerWidthCls} shadow-2xl` : ''
          } ${
            layoutStyle === 'drawer_right'
              ? 'border-l'
              : layoutStyle === 'drawer_left'
                ? 'border-r'
                : ''
          }`}
        >
          {menuInner}
        </div>
      </div>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      id="navModal"
      aria-label="Navigation menu"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (isDrawer && e.target === e.currentTarget) handleClose();
      }}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        borderColor: palette.border,
      }}
      className={`pt-side-menu ${dialogClasses}`}
    >
      {menuInner}
    </dialog>
  );
};
