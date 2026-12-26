import React, { useState } from 'react';
import {
  Code2,
  Image as ImageIcon,
  ListTree,
  Palette,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { ScopedElementFrame } from '../../components/common/ScopedElementFrame';
import { NavModal } from '../../components/layout/NavModal';
import type { EffectiveMenuConfig } from '../../shared/resolvePageShell';
import type {
  BrandLogoConfig,
  GlobalElementRecord,
  MobileMenuBackdropStyle,
  MobileMenuCtaConfig,
  MobileMenuDrawerWidth,
  MobileMenuFontStyle,
  MobileMenuLayoutStyle,
  MobileMenuThemePreset,
} from '../../types/cms';
import type { ActionBehavior, NavLinkGroup, NavLinkItem } from '../../types/site';
import { ActionSettingsEditor } from './ActionSettingsEditor';
import { ColorField } from './ColorField';
import { CustomCssEditor } from './CustomCssEditor';
import { LogoConfigEditor } from './LogoConfigEditor';
import { NestedLinkListEditor } from './NestedLinkListEditor';
import {
  DualThemePreviewStage,
  PreviewThemeToggle,
  PreviewViewportToggle,
  type PreviewThemeMode,
  type PreviewViewport,
} from './ResponsivePreviewFrame';
import { RichTextEditorField } from './RichTextEditorField';

interface SideMenuEditorProps {
  item: GlobalElementRecord;
  onChangeContent: (nextContent: Record<string, unknown>) => void;
  onChangeSettings: (nextSettings: Record<string, unknown>) => void;
}

function normalizeAction(raw: unknown): ActionBehavior | undefined {
  if (
    raw === 'navigate' ||
    raw === 'scroll_section' ||
    raw === 'open_modal' ||
    raw === 'open_inquiry'
  ) {
    return raw;
  }
  return undefined;
}

function asNavLinks(raw: unknown): NavLinkItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry) => {
    const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const nested = Array.isArray(obj.children) ? asNavLinks(obj.children) : undefined;
    return {
      label: typeof obj.label === 'string' ? obj.label : '',
      href: typeof obj.href === 'string' ? obj.href : '/',
      action: normalizeAction(obj.action),
      targetBlank: typeof obj.targetBlank === 'boolean' ? obj.targetBlank : undefined,
      sectionId: typeof obj.sectionId === 'string' && obj.sectionId ? obj.sectionId : undefined,
      modalId: typeof obj.modalId === 'string' && obj.modalId ? obj.modalId : undefined,
      badge: typeof obj.badge === 'string' && obj.badge ? obj.badge : undefined,
      children: nested && nested.length > 0 ? nested : undefined,
    };
  });
}

function asLinkGroups(raw: unknown): NavLinkGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((grp) => {
    const obj = (grp && typeof grp === 'object' ? grp : {}) as Record<string, unknown>;
    return {
      heading: typeof obj.heading === 'string' ? obj.heading : '',
      links: asNavLinks(obj.links),
    };
  });
}

function asLogo(raw: unknown): BrandLogoConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return raw as BrandLogoConfig;
}

function asMenuCta(raw: unknown): MobileMenuCtaConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      enabled: false,
      label: 'Send an inquiry',
      href: '#inquiry',
      action: 'open_inquiry',
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    enabled: Boolean(obj.enabled),
    label: typeof obj.label === 'string' ? obj.label : 'Send an inquiry',
    href: typeof obj.href === 'string' ? obj.href : '#inquiry',
    action: normalizeAction(obj.action) ?? 'open_inquiry',
    targetBlank: typeof obj.targetBlank === 'boolean' ? obj.targetBlank : undefined,
    sectionId: typeof obj.sectionId === 'string' ? obj.sectionId : undefined,
    modalId: typeof obj.modalId === 'string' ? obj.modalId : undefined,
  };
}

/** Interactive Live Preview using the real NavModal inside an isolated responsive iframe */
export const SideMenuLivePreview: React.FC<{ item: GlobalElementRecord }> = ({ item }) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [themeMode, setThemeMode] = useState<PreviewThemeMode>('light');

  const customCss =
    typeof item.settings?.customCss === 'string' ? item.settings.customCss : undefined;
  const isCustomHtml =
    item.componentKey === 'custom_element' ||
    (item.content.customHtmlMode === true && typeof item.content.htmlTemplate === 'string');

  const menuConfig: EffectiveMenuConfig = {
    visible: true,
    source: 'global',
    label: item.name,
    brandName:
      typeof item.content.brandName === 'string' && item.content.brandName.trim()
        ? item.content.brandName
        : 'Purse TIME',
    logo: asLogo(item.content.logo),
    layoutStyle:
      (item.settings.layoutStyle as MobileMenuLayoutStyle | undefined) ?? 'fullscreen',
    drawerWidth: (item.settings.drawerWidth as MobileMenuDrawerWidth | undefined) ?? 'md',
    backdropStyle:
      (item.settings.backdropStyle as MobileMenuBackdropStyle | undefined) ?? 'dark',
    menuAlignment: item.settings.menuAlignment === 'center' ? 'center' : 'left',
    primaryFontStyle: item.settings.primaryFontStyle as MobileMenuFontStyle | undefined,
    themePreset: item.settings.themePreset as MobileMenuThemePreset | undefined,
    backgroundColor: item.settings.backgroundColor as string | undefined,
    textColor: item.settings.textColor as string | undefined,
    mutedTextColor: item.settings.mutedTextColor as string | undefined,
    accentColor: item.settings.accentColor as string | undefined,
    showSecondaryColumn: (item.settings.showSecondaryColumn as boolean | undefined) ?? true,
    showFooterBar: (item.settings.showFooterBar as boolean | undefined) ?? true,
    expandNestedByDefault: Boolean(item.settings.expandNestedByDefault),
    closeButtonLabel:
      typeof item.content.closeButtonLabel === 'string' && item.content.closeButtonLabel.trim()
        ? item.content.closeButtonLabel
        : 'Close',
    introText: typeof item.content.introText === 'string' ? item.content.introText : undefined,
    cta: asMenuCta(item.content.cta),
    primaryLinks: asNavLinks(item.content.primaryLinks),
    groups: asLinkGroups(item.content.groups),
    footerLeft: typeof item.content.footerLeft === 'string' ? item.content.footerLeft : undefined,
    footerRight:
      typeof item.content.footerRight === 'string' ? item.content.footerRight : undefined,
    customCss,
    isCustomHtml,
    customHtml:
      isCustomHtml && typeof item.content.htmlTemplate === 'string'
        ? item.content.htmlTemplate
        : undefined,
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PreviewViewportToggle value={viewport} onChange={setViewport} compact />
          <PreviewThemeToggle value={themeMode} onChange={setThemeMode} compact />
        </div>
        <span className="text-[10px] text-ink-3">
          Click any dropdown link inside the preview to expand it.
        </span>
      </div>

      <DualThemePreviewStage
        viewport={viewport}
        themeMode={themeMode}
        height={560}
        title={`Side Menu preview: ${item.name}`}
      >
        <div className="h-[560px] w-full overflow-y-auto">
          <ScopedElementFrame instanceId={`side-menu-preview-${item.id}`} customCss={customCss}>
            <NavModal overrideConfig={menuConfig} inlinePreview />
          </ScopedElementFrame>
        </div>
      </DualThemePreviewStage>
    </div>
  );
};

/**
 * Dedicated full-customization Side / Mobile Menu Editor.
 * Organized into clean sub-tabs so editors can independently tune:
 * 1. Links & Dropdowns (primary nested groups + secondary columns)
 * 2. Layout & Theme (fullscreen/drawer, width, backdrop, fonts, colors)
 * 3. Branding, Intro & CTA (logo handling, WYSIWYG intro note, CTA button, footer notes)
 * 4. Custom CSS (scoped CSS override)
 */
export const SideMenuEditor: React.FC<SideMenuEditorProps> = ({
  item,
  onChangeContent,
  onChangeSettings,
}) => {
  const [sectionTab, setSectionTab] = useState<'links' | 'layout' | 'branding' | 'css'>('links');
  const menuCta = asMenuCta(item.content.cta);
  const menuThemePreset =
    (item.settings.themePreset as MobileMenuThemePreset | undefined) ?? 'navy';
  const groups = asLinkGroups(item.content.groups);

  const subTabs: Array<{
    key: 'links' | 'layout' | 'branding' | 'css';
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { key: 'links', label: 'Links & Dropdowns', icon: ListTree },
    { key: 'layout', label: 'Layout & Theme', icon: SlidersHorizontal },
    { key: 'branding', label: 'Branding, Intro & CTA', icon: ImageIcon },
    { key: 'css', label: 'Custom CSS', icon: Code2 },
  ];

  return (
    <div className="grid gap-5">
      {/* Dedicated Side Menu Sub-Editor Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-hairline pb-3">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = sectionTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSectionTab(t.key)}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 border px-3 text-xs font-medium transition-colors ${
                active
                  ? 'border-[#122A55] bg-[#122A55] text-white'
                  : 'border-hairline bg-subtle text-ink-2 hover:border-gold hover:text-heading'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LINKS & NESTED DROPDOWN GROUPS */}
      {sectionTab === 'links' && (
        <div className="grid gap-5">
          <NestedLinkListEditor
            title="Primary Menu Links & Dropdown Groups"
            links={asNavLinks(item.content.primaryLinks)}
            onChange={(primaryLinks) => onChangeContent({ ...item.content, primaryLinks })}
          />

          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-heading">
                  Secondary Menu Link Columns
                </span>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-2">
                  <input
                    type="checkbox"
                    checked={item.settings.showSecondaryColumn !== false}
                    onChange={(e) =>
                      onChangeSettings({
                        ...item.settings,
                        showSecondaryColumn: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#B53555]"
                  />
                  <span>Visible</span>
                </label>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeContent({
                    ...item.content,
                    groups: [
                      ...groups,
                      {
                        heading: 'New Column',
                        links: [{ label: 'Collections', href: '/gallery' }],
                      },
                    ],
                  })
                }
                className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-rose"
              >
                <Plus className="h-3 w-3" />
                Add Column
              </button>
            </div>

            {item.settings.showSecondaryColumn !== false &&
              groups.map((group, gIdx) => (
                <div key={gIdx} className="grid gap-3 border border-hairline bg-bg p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={group.heading}
                      onChange={(e) =>
                        onChangeContent({
                          ...item.content,
                          groups: groups.map((g, i) =>
                            i === gIdx ? { ...g, heading: e.target.value } : g
                          ),
                        })
                      }
                      placeholder="Column Heading"
                      aria-label="Column heading"
                      className="h-8 flex-1 border border-control bg-surface px-2.5 text-xs font-medium text-heading focus:border-rose focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeContent({
                          ...item.content,
                          groups: groups.filter((_, i) => i !== gIdx),
                        })
                      }
                      className="inline-flex h-8 cursor-pointer items-center gap-1 border border-hairline px-2.5 text-[11px] text-ink-3 hover:border-error hover:text-error"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove Column
                    </button>
                  </div>

                  <NestedLinkListEditor
                    title={`${group.heading || 'Column'} Links & Dropdowns`}
                    links={group.links}
                    onChange={(links) =>
                      onChangeContent({
                        ...item.content,
                        groups: groups.map((g, i) => (i === gIdx ? { ...g, links } : g)),
                      })
                    }
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 2: LAYOUT & SURFACE THEME */}
      {sectionTab === 'layout' && (
        <div className="grid gap-5">
          <div className="grid gap-3.5 border border-hairline bg-subtle/40 p-4">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-gold-ink" />
              <span className="text-xs font-semibold text-heading">
                Side Menu Layout &amp; Structure
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">Presentation Layout</label>
                <select
                  value={
                    (item.settings.layoutStyle as MobileMenuLayoutStyle | undefined) ?? 'fullscreen'
                  }
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      layoutStyle: e.target.value as MobileMenuLayoutStyle,
                    })
                  }
                  aria-label="Menu presentation layout"
                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="fullscreen">Full-Screen Editorial Modal</option>
                  <option value="drawer_right">Right Slide-Over Side Drawer</option>
                  <option value="drawer_left">Left Slide-Over Side Drawer</option>
                </select>
              </div>

              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">Drawer Width</label>
                <select
                  value={(item.settings.drawerWidth as MobileMenuDrawerWidth | undefined) ?? 'md'}
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      drawerWidth: e.target.value as MobileMenuDrawerWidth,
                    })
                  }
                  aria-label="Drawer width"
                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="sm">Compact (380px)</option>
                  <option value="md">Standard (480px)</option>
                  <option value="lg">Wide (600px)</option>
                </select>
              </div>

              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">Backdrop Overlay</label>
                <select
                  value={
                    (item.settings.backdropStyle as MobileMenuBackdropStyle | undefined) ?? 'dark'
                  }
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      backdropStyle: e.target.value as MobileMenuBackdropStyle,
                    })
                  }
                  aria-label="Backdrop style"
                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="dark">Deep Dimmed</option>
                  <option value="blur">Frosted Blur</option>
                  <option value="subtle">Subtle Tint</option>
                </select>
              </div>

              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">Primary Link Font</label>
                <select
                  value={
                    (item.settings.primaryFontStyle as MobileMenuFontStyle | undefined) ?? 'script'
                  }
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      primaryFontStyle: e.target.value as MobileMenuFontStyle,
                    })
                  }
                  aria-label="Primary link typography"
                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="script">Purse TIME Script</option>
                  <option value="serif">Editorial Serif (Newsreader)</option>
                  <option value="sans">Clean Uppercase Sans</option>
                </select>
              </div>

              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">Link Alignment</label>
                <select
                  value={(item.settings.menuAlignment as 'left' | 'center' | undefined) ?? 'left'}
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      menuAlignment: e.target.value as 'left' | 'center',
                    })
                  }
                  aria-label="Menu alignment"
                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="left">Left Aligned</option>
                  <option value="center">Centered</option>
                </select>
              </div>

              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">Close Button Label</label>
                <input
                  type="text"
                  value={
                    typeof item.content.closeButtonLabel === 'string'
                      ? item.content.closeButtonLabel
                      : 'Close'
                  }
                  onChange={(e) =>
                    onChangeContent({ ...item.content, closeButtonLabel: e.target.value })
                  }
                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
              <label className="flex cursor-pointer items-center justify-between gap-2 border border-hairline bg-surface px-2.5 py-2 text-xs text-heading">
                <span>Show Secondary Columns</span>
                <input
                  type="checkbox"
                  checked={item.settings.showSecondaryColumn !== false}
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      showSecondaryColumn: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#B53555]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 border border-hairline bg-surface px-2.5 py-2 text-xs text-heading">
                <span>Show Footer Bar</span>
                <input
                  type="checkbox"
                  checked={item.settings.showFooterBar !== false}
                  onChange={(e) =>
                    onChangeSettings({ ...item.settings, showFooterBar: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#B53555]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 border border-hairline bg-surface px-2.5 py-2 text-xs text-heading">
                <span>Expand Dropdowns by Default</span>
                <input
                  type="checkbox"
                  checked={Boolean(item.settings.expandNestedByDefault)}
                  onChange={(e) =>
                    onChangeSettings({
                      ...item.settings,
                      expandNestedByDefault: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#B53555]"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-3 border border-hairline bg-subtle/40 p-4">
            <div className="flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-gold-ink" />
              <span className="text-xs font-semibold text-heading">Surface Theme &amp; Colors</span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['navy', 'Midnight Navy', '#122A55'],
                  ['obsidian', 'Obsidian Leather', '#1A1918'],
                  ['ivory', 'Ivory Parchment', '#FAF8F5'],
                  ['custom', 'Custom Colors', '#B53555'],
                ] as const
              ).map(([key, label, swatch]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeSettings({ ...item.settings, themePreset: key })}
                  className={`flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-left text-xs font-medium ${
                    menuThemePreset === key
                      ? 'border-[#B53555] bg-[#122A55] text-white'
                      : 'border-hairline bg-surface text-heading hover:border-gold'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 border border-black/20"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            {menuThemePreset === 'custom' && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                {(
                  [
                    ['backgroundColor', 'Background', '#122A55'],
                    ['textColor', 'Primary Text', '#FAF8F5'],
                    ['mutedTextColor', 'Secondary Text', '#D4DCE8'],
                    ['accentColor', 'Accent & Icons', '#DFB572'],
                  ] as const
                ).map(([key, label, fallback]) => (
                  <ColorField
                    key={key}
                    label={label}
                    value={typeof item.settings[key] === 'string' ? (item.settings[key] as string) : fallback}
                    fallbackHex={fallback}
                    showPalette={false}
                    onChange={(val) =>
                      onChangeSettings({ ...item.settings, [key]: val })
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BRANDING, INTRO, CTA & FOOTER BAR */}
      {sectionTab === 'branding' && (
        <div className="grid gap-5">
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-heading">Menu Brand Name</label>
            <input
              value={typeof item.content.brandName === 'string' ? item.content.brandName : ''}
              onChange={(e) => onChangeContent({ ...item.content, brandName: e.target.value })}
              placeholder="Purse TIME"
              className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
            />
          </div>

          <LogoConfigEditor
            slot="menu"
            value={asLogo(item.content.logo)}
            onChange={(logo) => onChangeContent({ ...item.content, logo })}
          />

          <RichTextEditorField
            label="Optional Menu Intro Note"
            value={typeof item.content.introText === 'string' ? item.content.introText : ''}
            onChange={(introText) => onChangeContent({ ...item.content, introText })}
            minHeightClass="min-h-20"
          />

          <div className="grid gap-3 border border-hairline bg-subtle/40 p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-heading">
              <span>Show Featured Action Button (CTA) inside Menu</span>
              <input
                type="checkbox"
                checked={menuCta.enabled}
                onChange={(e) =>
                  onChangeContent({
                    ...item.content,
                    cta: { ...menuCta, enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#B53555]"
              />
            </label>

            {menuCta.enabled && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={menuCta.label}
                  onChange={(e) =>
                    onChangeContent({
                      ...item.content,
                      cta: { ...menuCta, label: e.target.value },
                    })
                  }
                  placeholder="Button label"
                  aria-label="CTA button label"
                  className="h-8 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none sm:col-span-3"
                />
                <div className="sm:col-span-3">
                  <ActionSettingsEditor
                    title="When CTA Button Is Clicked"
                    value={{
                      action: menuCta.action,
                      href: menuCta.href,
                      targetBlank: menuCta.targetBlank,
                      sectionId: menuCta.sectionId,
                      modalId: menuCta.modalId,
                    }}
                    onChange={(nextAction) =>
                      onChangeContent({
                        ...item.content,
                        cta: {
                          ...menuCta,
                          action:
                            nextAction.action === 'link' ? 'navigate' : nextAction.action,
                          href: nextAction.href,
                          targetBlank: nextAction.targetBlank,
                          sectionId: nextAction.sectionId,
                          modalId: nextAction.modalId,
                        },
                      })
                    }
                    compact
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Menu Footer Left Note</label>
              <input
                value={typeof item.content.footerLeft === 'string' ? item.content.footerLeft : ''}
                onChange={(e) => onChangeContent({ ...item.content, footerLeft: e.target.value })}
                className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Menu Footer Right Note</label>
              <input
                value={typeof item.content.footerRight === 'string' ? item.content.footerRight : ''}
                onChange={(e) => onChangeContent({ ...item.content, footerRight: e.target.value })}
                className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SCOPED CUSTOM CSS */}
      {sectionTab === 'css' && (
        <CustomCssEditor
          label="Side Menu Custom CSS Override"
          componentKey="site_menu"
          value={typeof item.settings.customCss === 'string' ? item.settings.customCss : ''}
          onChange={(css) => onChangeSettings({ ...item.settings, customCss: css })}
        />
      )}
    </div>
  );
};
