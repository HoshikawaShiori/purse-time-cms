import type { ExtendedSiteSettings } from '../types/admin';
import type {
  BrandLogoConfig,
  ElementThemeOverride,
  GlobalElementRecord,
  MobileMenuBackdropStyle,
  MobileMenuCtaConfig,
  MobileMenuDrawerWidth,
  MobileMenuFontStyle,
  MobileMenuLayoutStyle,
  MobileMenuThemePreset,
  PageElementInstance,
  PageRecord,
} from '../types/cms';
import type { NavigationConfig, NavLinkGroup, NavLinkItem } from '../types/site';

export interface EffectiveHeaderConfig {
  visible: boolean;
  source: 'global' | 'override';
  label: string;
  brandName?: string;
  logo?: BrandLogoConfig;
  topStart?: NavLinkItem[];
  topEnd?: NavLinkItem[];
  showMenuButton?: boolean;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  isCustomHtml?: boolean;
  customHtml?: string;
}

export interface EffectiveFooterConfig {
  visible: boolean;
  source: 'global' | 'override';
  label: string;
  brandName?: string;
  logo?: BrandLogoConfig;
  footerTagline?: string;
  copyright?: string;
  disclaimer?: string;
  footerGroups?: NavLinkGroup[];
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  isCustomHtml?: boolean;
  customHtml?: string;
}

export interface EffectiveMenuConfig {
  visible: boolean;
  source: 'global' | 'override';
  label: string;
  brandName?: string;
  logo?: BrandLogoConfig;
  layoutStyle?: MobileMenuLayoutStyle;
  drawerWidth?: MobileMenuDrawerWidth;
  backdropStyle?: MobileMenuBackdropStyle;
  menuAlignment?: 'left' | 'center';
  primaryFontStyle?: MobileMenuFontStyle;
  themePreset?: MobileMenuThemePreset;
  backgroundColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
  showSecondaryColumn?: boolean;
  showFooterBar?: boolean;
  expandNestedByDefault?: boolean;
  closeButtonLabel?: string;
  introText?: string;
  cta?: MobileMenuCtaConfig;
  primaryLinks?: NavLinkItem[];
  groups?: NavLinkGroup[];
  footerLeft?: string;
  footerRight?: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  isCustomHtml?: boolean;
  customHtml?: string;
}

export interface EffectivePageShell {
  header: EffectiveHeaderConfig;
  footer: EffectiveFooterConfig;
  menu: EffectiveMenuConfig;
  elements: PageElementInstance[];
  effectiveHeadScripts: string[];
  effectiveBodyScripts: string[];
}

function extractCustomHtml(
  el: GlobalElementRecord | undefined
): { isCustomHtml: true; customHtml: string } | { isCustomHtml: false } {
  if (!el) return { isCustomHtml: false };
  const html = typeof el.content?.htmlTemplate === 'string' ? el.content.htmlTemplate : '';
  if (el.componentKey === 'custom_element' || (el.content?.customHtmlMode === true && html)) {
    return { isCustomHtml: true, customHtml: html };
  }
  return { isCustomHtml: false };
}

function asThemeOverride(raw: unknown): ElementThemeOverride | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.enabled !== 'boolean') return undefined;
  return obj as unknown as ElementThemeOverride;
}

function asLogoConfig(raw: unknown): BrandLogoConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const mode = obj.mode;
  if (
    mode !== 'site_default' &&
    mode !== 'custom_image' &&
    mode !== 'text_only' &&
    mode !== 'hidden'
  ) {
    return undefined;
  }
  return {
    mode,
    logoUrl: typeof obj.logoUrl === 'string' ? obj.logoUrl : undefined,
    logoDarkUrl: typeof obj.logoDarkUrl === 'string' ? obj.logoDarkUrl : undefined,
    logoScrollUrl: typeof obj.logoScrollUrl === 'string' ? obj.logoScrollUrl : undefined,
    logoAlt: typeof obj.logoAlt === 'string' ? obj.logoAlt : undefined,
    logoHref: typeof obj.logoHref === 'string' ? obj.logoHref : undefined,
    showBrandText: typeof obj.showBrandText === 'boolean' ? obj.showBrandText : undefined,
  };
}

function pickLogo(
  inlineLogo: BrandLogoConfig | undefined,
  linkedLogo: BrandLogoConfig | undefined,
  fallbackLogo: BrandLogoConfig | undefined
): BrandLogoConfig | undefined {
  if (inlineLogo && inlineLogo.mode !== 'site_default') return inlineLogo;
  if (inlineLogo && inlineLogo.mode === 'site_default' && inlineLogo.showBrandText !== undefined) {
    return inlineLogo;
  }
  return linkedLogo ?? fallbackLogo;
}

/**
 * Deterministic Global + Page Override resolver shared by the live Storefront
 * and the Admin Page Builder preview canvas.
 */
export function resolvePageShell(params: {
  page: PageRecord;
  elements: PageElementInstance[];
  globalElements: GlobalElementRecord[];
  navigation: NavigationConfig | null;
  siteSettings: ExtendedSiteSettings | null;
}): EffectivePageShell {
  const { page, elements, globalElements, navigation, siteSettings } = params;
  const overrides = page.overrides;

  /* 1. Resolve Header */
  const defaultGlobalHeader = globalElements.find(
    (g) => g.slot === 'header' && g.isDefaultForSlot
  );
  const headerOverride = overrides?.header;
  const defHeaderCustom = extractCustomHtml(defaultGlobalHeader);
  let header: EffectiveHeaderConfig = {
    visible: true,
    source: 'global',
    label: defaultGlobalHeader?.name ?? 'Default Showroom Header',
    brandName:
      (defaultGlobalHeader?.content?.brandName as string | undefined) ?? siteSettings?.brandName,
    logo: asLogoConfig(defaultGlobalHeader?.content?.logo),
    topStart:
      (defaultGlobalHeader?.content?.topStart as NavLinkItem[] | undefined) ?? navigation?.topStart,
    topEnd:
      (defaultGlobalHeader?.content?.topEnd as NavLinkItem[] | undefined) ?? navigation?.topEnd,
    showMenuButton: (defaultGlobalHeader?.settings?.showMenuButton as boolean | undefined) ?? true,
    customCss: defaultGlobalHeader?.settings?.customCss as string | undefined,
    themeOverride: asThemeOverride(defaultGlobalHeader?.settings?.themeOverride),
    ...(defHeaderCustom.isCustomHtml ? defHeaderCustom : {}),
  };

  if (headerOverride?.mode === 'hidden') {
    header = { visible: false, source: 'override', label: 'Hidden on this page' };
  } else if (headerOverride?.mode === 'override') {
    const linked = headerOverride.globalElementId
      ? globalElements.find((g) => g.id === headerOverride.globalElementId)
      : undefined;
    const inline = headerOverride.inlineConfig;
    const linkedHeaderCustom = extractCustomHtml(linked);
    header = {
      visible: true,
      source: 'override',
      label: linked?.name ?? 'Custom Page Header',
      brandName:
        (inline?.brandName as string | undefined) ??
        (linked?.content?.brandName as string | undefined) ??
        header.brandName,
      logo: pickLogo(
        asLogoConfig(inline?.logo),
        asLogoConfig(linked?.content?.logo),
        header.logo
      ),
      topStart:
        (inline?.topStart as NavLinkItem[] | undefined) ??
        (linked?.content?.topStart as NavLinkItem[] | undefined) ??
        header.topStart,
      topEnd:
        (inline?.topEnd as NavLinkItem[] | undefined) ??
        (linked?.content?.topEnd as NavLinkItem[] | undefined) ??
        header.topEnd,
      showMenuButton:
        (inline?.showMenuButton as boolean | undefined) ??
        (linked?.settings?.showMenuButton as boolean | undefined) ??
        true,
      customCss:
        (inline?.customCss as string | undefined) ??
        (linked?.settings?.customCss as string | undefined) ??
        header.customCss,
      themeOverride:
        asThemeOverride(inline?.themeOverride) ??
        asThemeOverride(linked?.settings?.themeOverride) ??
        header.themeOverride,
      isCustomHtml: linked ? linkedHeaderCustom.isCustomHtml : header.isCustomHtml,
      customHtml: linked
        ? linkedHeaderCustom.isCustomHtml
          ? linkedHeaderCustom.customHtml
          : undefined
        : header.customHtml,
    };
  }

  /* 2. Resolve Footer */
  const defaultGlobalFooter = globalElements.find(
    (g) => g.slot === 'footer' && g.isDefaultForSlot
  );
  const footerOverride = overrides?.footer;
  const defFooterCustom = extractCustomHtml(defaultGlobalFooter);
  let footer: EffectiveFooterConfig = {
    visible: true,
    source: 'global',
    label: defaultGlobalFooter?.name ?? 'Default Showroom Footer',
    brandName:
      (defaultGlobalFooter?.content?.brandName as string | undefined) ?? siteSettings?.brandName,
    logo: asLogoConfig(defaultGlobalFooter?.content?.logo),
    footerTagline:
      (defaultGlobalFooter?.content?.footerTagline as string | undefined) ??
      siteSettings?.footerTagline,
    copyright:
      (defaultGlobalFooter?.content?.copyright as string | undefined) ?? siteSettings?.copyright,
    disclaimer:
      (defaultGlobalFooter?.content?.disclaimer as string | undefined) ?? siteSettings?.disclaimer,
    footerGroups:
      (defaultGlobalFooter?.content?.footerGroups as NavLinkGroup[] | undefined) ??
      navigation?.footerGroups,
    customCss: defaultGlobalFooter?.settings?.customCss as string | undefined,
    themeOverride: asThemeOverride(defaultGlobalFooter?.settings?.themeOverride),
    ...(defFooterCustom.isCustomHtml ? defFooterCustom : {}),
  };

  if (footerOverride?.mode === 'hidden') {
    footer = { visible: false, source: 'override', label: 'Hidden on this page' };
  } else if (footerOverride?.mode === 'override') {
    const linked = footerOverride.globalElementId
      ? globalElements.find((g) => g.id === footerOverride.globalElementId)
      : undefined;
    const inline = footerOverride.inlineConfig;
    const linkedFooterCustom = extractCustomHtml(linked);
    footer = {
      visible: true,
      source: 'override',
      label: linked?.name ?? 'Custom Page Footer',
      brandName:
        (inline?.brandName as string | undefined) ??
        (linked?.content?.brandName as string | undefined) ??
        footer.brandName,
      logo: pickLogo(
        asLogoConfig(inline?.logo),
        asLogoConfig(linked?.content?.logo),
        footer.logo
      ),
      footerTagline:
        (inline?.footerTagline as string | undefined) ??
        (linked?.content?.footerTagline as string | undefined) ??
        footer.footerTagline,
      copyright:
        (inline?.copyright as string | undefined) ??
        (linked?.content?.copyright as string | undefined) ??
        footer.copyright,
      disclaimer:
        (inline?.disclaimer as string | undefined) ??
        (linked?.content?.disclaimer as string | undefined) ??
        footer.disclaimer,
      footerGroups:
        (inline?.footerGroups as NavLinkGroup[] | undefined) ??
        (linked?.content?.footerGroups as NavLinkGroup[] | undefined) ??
        footer.footerGroups,
      customCss:
        (inline?.customCss as string | undefined) ??
        (linked?.settings?.customCss as string | undefined) ??
        footer.customCss,
      themeOverride:
        asThemeOverride(inline?.themeOverride) ??
        asThemeOverride(linked?.settings?.themeOverride) ??
        footer.themeOverride,
      isCustomHtml: linked ? linkedFooterCustom.isCustomHtml : footer.isCustomHtml,
      customHtml: linked
        ? linkedFooterCustom.isCustomHtml
          ? linkedFooterCustom.customHtml
          : undefined
        : footer.customHtml,
    };
  }

  /* 3. Resolve Mobile / Side Menu */
  const defaultGlobalMenu = globalElements.find((g) => g.slot === 'menu' && g.isDefaultForSlot);
  const menuOverride = overrides?.menu;
  const defMenuSettings = defaultGlobalMenu?.settings ?? {};
  const defMenuContent = defaultGlobalMenu?.content ?? {};
  const defMenuCustom = extractCustomHtml(defaultGlobalMenu);
  let menu: EffectiveMenuConfig = {
    visible: true,
    source: 'global',
    label: defaultGlobalMenu?.name ?? 'Default Showroom Menu',
    brandName: (defMenuContent.brandName as string | undefined) ?? siteSettings?.brandName,
    logo: asLogoConfig(defMenuContent.logo),
    layoutStyle: (defMenuSettings.layoutStyle as MobileMenuLayoutStyle | undefined) ?? 'fullscreen',
    drawerWidth: (defMenuSettings.drawerWidth as MobileMenuDrawerWidth | undefined) ?? 'md',
    backdropStyle: (defMenuSettings.backdropStyle as MobileMenuBackdropStyle | undefined) ?? 'dark',
    menuAlignment: (defMenuSettings.menuAlignment as 'left' | 'center' | undefined) ?? 'left',
    primaryFontStyle: (defMenuSettings.primaryFontStyle as MobileMenuFontStyle | undefined) ?? 'script',
    themePreset: (defMenuSettings.themePreset as MobileMenuThemePreset | undefined) ?? 'navy',
    backgroundColor: defMenuSettings.backgroundColor as string | undefined,
    textColor: defMenuSettings.textColor as string | undefined,
    mutedTextColor: defMenuSettings.mutedTextColor as string | undefined,
    accentColor: defMenuSettings.accentColor as string | undefined,
    showSecondaryColumn: (defMenuSettings.showSecondaryColumn as boolean | undefined) ?? true,
    showFooterBar: (defMenuSettings.showFooterBar as boolean | undefined) ?? true,
    expandNestedByDefault: (defMenuSettings.expandNestedByDefault as boolean | undefined) ?? false,
    closeButtonLabel: (defMenuContent.closeButtonLabel as string | undefined) ?? 'Close',
    introText: defMenuContent.introText as string | undefined,
    cta: defMenuContent.cta as MobileMenuCtaConfig | undefined,
    primaryLinks:
      (defMenuContent.primaryLinks as NavLinkItem[] | undefined) ?? navigation?.modalPrimary,
    groups: (defMenuContent.groups as NavLinkGroup[] | undefined) ?? navigation?.modalGroups,
    footerLeft: (defMenuContent.footerLeft as string | undefined) ?? siteSettings?.modalFooterLeft,
    footerRight:
      (defMenuContent.footerRight as string | undefined) ?? siteSettings?.modalFooterRight,
    customCss: defMenuSettings.customCss as string | undefined,
    themeOverride: asThemeOverride(defMenuSettings.themeOverride),
    ...(defMenuCustom.isCustomHtml ? defMenuCustom : {}),
  };

  if (menuOverride?.mode === 'hidden') {
    menu = { visible: false, source: 'override', label: 'Hidden on this page' };
  } else if (menuOverride?.mode === 'override') {
    const linked = menuOverride.globalElementId
      ? globalElements.find((g) => g.id === menuOverride.globalElementId)
      : undefined;
    const inline = menuOverride.inlineConfig;
    const lContent = linked?.content ?? {};
    const lSettings = linked?.settings ?? {};
    const linkedMenuCustom = extractCustomHtml(linked);
    menu = {
      visible: true,
      source: 'override',
      label: linked?.name ?? 'Custom Page Menu',
      brandName:
        (inline?.brandName as string | undefined) ??
        (lContent.brandName as string | undefined) ??
        menu.brandName,
      logo: pickLogo(asLogoConfig(inline?.logo), asLogoConfig(lContent.logo), menu.logo),
      layoutStyle:
        (inline?.layoutStyle as MobileMenuLayoutStyle | undefined) ??
        (lSettings.layoutStyle as MobileMenuLayoutStyle | undefined) ??
        menu.layoutStyle,
      drawerWidth:
        (inline?.drawerWidth as MobileMenuDrawerWidth | undefined) ??
        (lSettings.drawerWidth as MobileMenuDrawerWidth | undefined) ??
        menu.drawerWidth,
      backdropStyle:
        (inline?.backdropStyle as MobileMenuBackdropStyle | undefined) ??
        (lSettings.backdropStyle as MobileMenuBackdropStyle | undefined) ??
        menu.backdropStyle,
      menuAlignment:
        (inline?.menuAlignment as 'left' | 'center' | undefined) ??
        (lSettings.menuAlignment as 'left' | 'center' | undefined) ??
        menu.menuAlignment,
      primaryFontStyle:
        (inline?.primaryFontStyle as MobileMenuFontStyle | undefined) ??
        (lSettings.primaryFontStyle as MobileMenuFontStyle | undefined) ??
        menu.primaryFontStyle,
      themePreset:
        (inline?.themePreset as MobileMenuThemePreset | undefined) ??
        (lSettings.themePreset as MobileMenuThemePreset | undefined) ??
        menu.themePreset,
      backgroundColor:
        (inline?.backgroundColor as string | undefined) ??
        (lSettings.backgroundColor as string | undefined) ??
        menu.backgroundColor,
      textColor:
        (inline?.textColor as string | undefined) ??
        (lSettings.textColor as string | undefined) ??
        menu.textColor,
      mutedTextColor:
        (inline?.mutedTextColor as string | undefined) ??
        (lSettings.mutedTextColor as string | undefined) ??
        menu.mutedTextColor,
      accentColor:
        (inline?.accentColor as string | undefined) ??
        (lSettings.accentColor as string | undefined) ??
        menu.accentColor,
      showSecondaryColumn:
        (inline?.showSecondaryColumn as boolean | undefined) ??
        (lSettings.showSecondaryColumn as boolean | undefined) ??
        menu.showSecondaryColumn,
      showFooterBar:
        (inline?.showFooterBar as boolean | undefined) ??
        (lSettings.showFooterBar as boolean | undefined) ??
        menu.showFooterBar,
      expandNestedByDefault:
        (inline?.expandNestedByDefault as boolean | undefined) ??
        (lSettings.expandNestedByDefault as boolean | undefined) ??
        menu.expandNestedByDefault,
      closeButtonLabel:
        (inline?.closeButtonLabel as string | undefined) ??
        (lContent.closeButtonLabel as string | undefined) ??
        menu.closeButtonLabel,
      introText:
        (inline?.introText as string | undefined) ??
        (lContent.introText as string | undefined) ??
        menu.introText,
      cta:
        (inline?.cta as MobileMenuCtaConfig | undefined) ??
        (lContent.cta as MobileMenuCtaConfig | undefined) ??
        menu.cta,
      primaryLinks:
        (inline?.primaryLinks as NavLinkItem[] | undefined) ??
        (lContent.primaryLinks as NavLinkItem[] | undefined) ??
        menu.primaryLinks,
      groups:
        (inline?.groups as NavLinkGroup[] | undefined) ??
        (lContent.groups as NavLinkGroup[] | undefined) ??
        menu.groups,
      footerLeft:
        (inline?.footerLeft as string | undefined) ??
        (lContent.footerLeft as string | undefined) ??
        menu.footerLeft,
      footerRight:
        (inline?.footerRight as string | undefined) ??
        (lContent.footerRight as string | undefined) ??
        menu.footerRight,
      customCss:
        (inline?.customCss as string | undefined) ??
        (lSettings.customCss as string | undefined) ??
        menu.customCss,
      themeOverride:
        asThemeOverride(inline?.themeOverride) ??
        asThemeOverride(lSettings.themeOverride) ??
        menu.themeOverride,
      isCustomHtml: linked ? linkedMenuCustom.isCustomHtml : menu.isCustomHtml,
      customHtml: linked
        ? linkedMenuCustom.isCustomHtml
          ? linkedMenuCustom.customHtml
          : undefined
        : menu.customHtml,
    };
  }

  /* 4. Resolve Linked Global Section Elements */
  const resolvedElements = elements.map((inst) => {
    if (!inst.globalElementId) return inst;
    const globalRef = globalElements.find((g) => g.id === inst.globalElementId);
    if (!globalRef) return inst;
    const globalCss =
      typeof globalRef.settings?.customCss === 'string' ? globalRef.settings.customCss.trim() : '';
    const instCss =
      typeof inst.settings?.customCss === 'string' ? inst.settings.customCss.trim() : '';
    const mergedCss = [globalCss, instCss].filter(Boolean).join('\n\n');
    const instTheme = asThemeOverride(inst.settings?.themeOverride);
    const globalTheme = asThemeOverride(globalRef.settings?.themeOverride);
    const effectiveTheme = instTheme?.enabled ? instTheme : (globalTheme ?? instTheme);
    return {
      ...inst,
      componentKey: globalRef.componentKey,
      content: globalRef.content,
      settings: {
        ...globalRef.settings,
        ...inst.settings,
        ...(mergedCss ? { customCss: mergedCss } : {}),
        ...(effectiveTheme ? { themeOverride: effectiveTheme } : {}),
      },
    };
  });

  /* 5. Resolve Effective Custom Scripts */
  const effectiveHeadScripts: string[] = [];
  const effectiveBodyScripts: string[] = [];
  if (!overrides?.disableGlobalScripts && siteSettings?.customScripts?.enabled) {
    if (siteSettings.customScripts.head?.trim()) {
      effectiveHeadScripts.push(siteSettings.customScripts.head.trim());
    }
    if (siteSettings.customScripts.bodyEnd?.trim()) {
      effectiveBodyScripts.push(siteSettings.customScripts.bodyEnd.trim());
    }
  }
  if (page.customScripts?.enabled) {
    if (page.customScripts.head?.trim()) {
      effectiveHeadScripts.push(page.customScripts.head.trim());
    }
    if (page.customScripts.bodyEnd?.trim()) {
      effectiveBodyScripts.push(page.customScripts.bodyEnd.trim());
    }
  }

  return {
    header,
    footer,
    menu,
    elements: resolvedElements,
    effectiveHeadScripts,
    effectiveBodyScripts,
  };
}
