import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  Lock,
  Moon,
  PanelBottom,
  PanelRight,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { BrandHeadingText } from '../../components/common/BrandHeadingText';
import { useResolvedCustomFonts } from '../../hooks/useResolvedCustomFonts';
import {
  createFontFromUrl,
  deriveFontNameFromFileName,
  deriveFontNameFromUrl,
  fontUploadService,
  getFontFormatLabel,
  uploadFontFile,
} from '../../services/media/fontUploadService';
import { formatFileSize } from '../../services/media/mediaUploadService';
import {
  BODY_FONT_PRESETS,
  DEFAULT_SITE_COLORS,
  DEFAULT_SITE_TYPOGRAPHY,
  HEADING_FONT_PRESETS,
  UI_FONT_PRESETS,
  getGoogleFontsUrl,
} from '../../shared/siteTheme';
import type { ExtendedSiteSettings } from '../../types/admin';
import type {
  CustomFontAsset,
  NavigationConfig,
  SiteColorSettings,
  SiteTypographySettings,
} from '../../types/site';
import { useAdminAuth } from '../auth/AuthContext';
import { useAdminDialog } from '../components/AdminDialogContext';
import { ColorField } from '../components/ColorField';
import { ImageUrlField, MediaPickerModal } from '../components/MediaPickerModal';
import { PreviewThemeToggle, type PreviewThemeMode } from '../components/ResponsivePreviewFrame';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

interface GlobalSettingsPageProps {
  basePath?: string;
}

export const GlobalSettingsPage: React.FC<GlobalSettingsPageProps> = ({ basePath = '/admin' }) => {
  const prefix = basePath.replace(/\/+$/, '');
  const { canEditCustomJs } = useAdminAuth();
  const { confirm } = useAdminDialog();
  const toast = useAdminToast();
  const [settings, setSettings] = useState<ExtendedSiteSettings | null>(null);
  const [navJson, setNavJson] = useState('');
  const [tab, setTab] = useState<'brand' | 'navigation' | 'seo' | 'analytics' | 'scripts'>('brand');
  const [logoPickerVariant, setLogoPickerVariant] = useState<'black' | 'white' | 'color' | null>(null);
  const [brandPreviewTheme, setBrandPreviewTheme] = useState<PreviewThemeMode>('both');

  /* Custom font upload / URL controls */
  const [fontSourceTab, setFontSourceTab] = useState<'upload' | 'url'>('upload');
  const [fontNameInput, setFontNameInput] = useState('');
  const [fontUrlInput, setFontUrlInput] = useState('');
  const [fontApplyTarget, setFontApplyTarget] = useState<'none' | 'headingFont' | 'bodyFont' | 'uiFont'>('headingFont');
  const [fontDragging, setFontDragging] = useState(false);
  const [fontBusy, setFontBusy] = useState(false);
  const [fontError, setFontError] = useState<string | null>(null);
  const fontFileRef = useRef<HTMLInputElement | null>(null);

  const customFonts = settings?.typography?.customFonts ?? [];
  const { fontFaceCss: previewFontFaceCss, stylesheetUrls: previewStylesheetUrls } =
    useResolvedCustomFonts(customFonts);

  const load = async () => {
    const [s, n] = await Promise.all([
      adminApiProvider.getSiteSettings(),
      adminApiProvider.getNavigation(),
    ]);
    setSettings(s);
    setNavJson(JSON.stringify(n, null, 2));
  };

  useEffect(() => {
    void load();
  }, []);

  /* Dynamically load Google Font presets + custom font stylesheets inside the admin settings preview */
  useEffect(() => {
    if (typeof document === 'undefined' || !settings?.typography) return;
    const url = getGoogleFontsUrl(settings.typography);
    const id = 'pt-admin-preview-fonts';
    const existing = document.getElementById(id) as HTMLLinkElement | null;
    if (!url) {
      existing?.remove();
    } else if (existing) {
      if (existing.href !== url) existing.href = url;
    } else {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = url;
      document.head.appendChild(link);
    }
  }, [settings?.typography]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const attr = 'data-pt-admin-custom-font-css';
    const existing = Array.from(document.head.querySelectorAll<HTMLLinkElement>(`link[${attr}]`));
    const needed = new Set(previewStylesheetUrls);
    existing.forEach((el) => {
      if (!needed.has(el.getAttribute('href') ?? '')) el.remove();
    });
    const present = new Set(
      Array.from(document.head.querySelectorAll<HTMLLinkElement>(`link[${attr}]`)).map(
        (el) => el.getAttribute('href') ?? ''
      )
    );
    previewStylesheetUrls.forEach((href) => {
      if (present.has(href)) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute(attr, 'true');
      document.head.appendChild(link);
    });
  }, [previewStylesheetUrls]);

  if (!settings) {
    return <div className="p-8 text-sm text-ink-2">Loading global website settings…</div>;
  }

  const registerCustomFont = (asset: CustomFontAsset) => {
    const existing = settings.typography?.customFonts ?? [];
    const nextFonts = [...existing.filter((f) => f.id !== asset.id), asset];
    const nextTypo: SiteTypographySettings = {
      ...DEFAULT_SITE_TYPOGRAPHY,
      ...(settings.typography ?? {}),
      customFonts: nextFonts,
    };
    if (fontApplyTarget !== 'none') {
      nextTypo[fontApplyTarget] = asset.name;
    }
    setSettings({ ...settings, typography: nextTypo });
    toast.success(
      `Custom font "${asset.name}" added${
        fontApplyTarget !== 'none'
          ? ` and applied to ${
              fontApplyTarget === 'headingFont'
                ? 'Headings'
                : fontApplyTarget === 'bodyFont'
                  ? 'Body'
                  : 'UI / Buttons'
            }`
          : ''
      }. Click Save Global Settings to publish.`
    );
  };

  const handleFontFile = async (file: File | null | undefined) => {
    if (!file) return;
    setFontError(null);
    setFontBusy(true);
    try {
      const derived = fontNameInput.trim() || deriveFontNameFromFileName(file.name);
      const asset = await uploadFontFile(file, derived);
      registerCustomFont(asset);
      setFontNameInput('');
      if (fontFileRef.current) fontFileRef.current.value = '';
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload font file.';
      setFontError(msg);
      toast.error(msg, 'Font upload failed');
    } finally {
      setFontBusy(false);
    }
  };

  const handleAddFontUrl = () => {
    setFontError(null);
    try {
      const asset = createFontFromUrl(fontUrlInput, fontNameInput);
      registerCustomFont(asset);
      setFontUrlInput('');
      setFontNameInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid font URL.';
      setFontError(msg);
      toast.error(msg, 'Invalid font URL');
    }
  };

  const handleRemoveCustomFont = async (asset: CustomFontAsset) => {
    const ok = await confirm({
      title: 'Remove Custom Font',
      message: `Remove "${asset.name}" from your custom fonts library? Any typography slot using it will revert to the default font.`,
      confirmLabel: 'Remove Font',
      tone: 'danger',
    });
    if (!ok) return;
    await fontUploadService.removeUploadedFontBlob(asset);
    const nextFonts = (settings.typography?.customFonts ?? []).filter((f) => f.id !== asset.id);
    const nextTypo: SiteTypographySettings = {
      ...DEFAULT_SITE_TYPOGRAPHY,
      ...(settings.typography ?? {}),
      customFonts: nextFonts,
    };
    if (nextTypo.headingFont?.toLowerCase() === asset.name.toLowerCase()) {
      nextTypo.headingFont = DEFAULT_SITE_TYPOGRAPHY.headingFont;
    }
    if (nextTypo.bodyFont?.toLowerCase() === asset.name.toLowerCase()) {
      nextTypo.bodyFont = DEFAULT_SITE_TYPOGRAPHY.bodyFont;
    }
    if (nextTypo.uiFont?.toLowerCase() === asset.name.toLowerCase()) {
      nextTypo.uiFont = DEFAULT_SITE_TYPOGRAPHY.uiFont;
    }
    setSettings({ ...settings, typography: nextTypo });
  };

  const applyCustomFontToSlot = (
    slot: 'headingFont' | 'bodyFont' | 'uiFont',
    fontName: string
  ) => {
    setSettings({
      ...settings,
      typography: {
        ...DEFAULT_SITE_TYPOGRAPHY,
        ...(settings.typography ?? {}),
        [slot]: fontName,
      },
    });
  };

  const handleSave = async () => {
    try {
      await adminApiProvider.saveSiteSettings(settings);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to save site settings.',
        'Save failed'
      );
      return;
    }
    try {
      const parsedNav = JSON.parse(navJson) as NavigationConfig;
      await adminApiProvider.saveNavigation(parsedNav);
    } catch {
      toast.warning(
        'Brand settings saved, but Navigation JSON has a syntax error and was not updated.',
        'Check Navigation JSON'
      );
      return;
    }
    toast.success('Global website settings saved and applied across the showroom.');
  };

  const handleResetDemo = async () => {
    const ok = await confirm({
      title: 'Reset Demo Data',
      message:
        'Restore all local showroom edits, custom pages, global elements, and settings back to the original Purse TIME defaults?',
      confirmLabel: 'Reset to Defaults',
      tone: 'danger',
    });
    if (!ok) return;
    adminApiProvider.resetDemoData();
    void load();
    toast.info('Demo data restored to original defaults.');
  };

  const inputCls =
    'h-10 w-full border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none';

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">
            Site Settings
          </h1>
          <p className="mt-1 font-sans text-sm text-ink-2">
            Site-wide brand identity, navigation menus, SEO defaults, and global scripts. Individual
            pages can override these in the Page Editor.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleResetDemo()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-hairline bg-surface px-3 text-xs font-medium text-ink-2 hover:border-error hover:text-error"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[#B53555] px-4 text-xs font-medium text-white hover:bg-[#122A55]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Global Settings
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 border-b border-hairline text-sm">
        {(
          [
            ['brand', 'Brand, Colors & Fonts'],
            ['navigation', 'Navigation & Footer'],
            ['seo', 'SEO Defaults'],
            ['analytics', 'Analytics & CRM'],
            ['scripts', 'Custom JS'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`cursor-pointer pb-3 font-medium transition-colors ${
              tab === key
                ? 'border-b-2 border-[#B53555] text-heading'
                : 'text-ink-3 hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-5 border border-hairline bg-surface p-6">
        {tab === 'brand' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">Brand Name</label>
                <input
                  value={settings.brandName}
                  onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">Footer Tagline</label>
                <input
                  value={settings.footerTagline}
                  onChange={(e) => setSettings({ ...settings, footerTagline: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">Copyright Notice</label>
                <input
                  value={settings.copyright}
                  onChange={(e) => setSettings({ ...settings, copyright: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">Footer Disclaimer</label>
                <input
                  value={settings.disclaimer}
                  onChange={(e) => setSettings({ ...settings, disclaimer: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 border-t border-hairline pt-4 md:grid-cols-3">
              {(['black', 'white', 'color'] as const).map((variant) => (
                <div key={variant} className="grid gap-2 border border-hairline bg-subtle p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium capitalize text-heading">
                      {variant} Logo Variant
                    </span>
                    <button
                      type="button"
                      onClick={() => setLogoPickerVariant(variant)}
                      className="inline-flex h-6 cursor-pointer items-center gap-1 border border-control bg-surface px-2 text-[10px] font-medium text-heading hover:border-rose hover:text-accent-ink"
                    >
                      <ImageIcon className="h-3 w-3 text-gold-ink" aria-hidden="true" />
                      Library
                    </button>
                  </div>
                  <div
                    className={`flex h-20 items-center justify-center border border-hairline ${
                      variant === 'white' ? 'bg-[#122A55]' : 'bg-white'
                    }`}
                  >
                    <img
                      src={settings.logos[variant]}
                      alt={`${variant} logo`}
                      className="h-14 w-14 object-contain"
                    />
                  </div>
                  <input
                    value={settings.logos[variant]}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        logos: { ...settings.logos, [variant]: e.target.value },
                      })
                    }
                    className="h-8 border border-control bg-surface px-2 font-mono text-[11px] text-ink"
                  />
                </div>
              ))}
              <MediaPickerModal
                open={logoPickerVariant !== null}
                selectedUrl={logoPickerVariant ? settings.logos[logoPickerVariant] : undefined}
                onSelect={(url) => {
                  if (!logoPickerVariant) return;
                  setSettings({
                    ...settings,
                    logos: { ...settings.logos, [logoPickerVariant]: url },
                  });
                }}
                onClose={() => setLogoPickerVariant(null)}
              />
            </div>

            {/* WEBSITE TYPOGRAPHY SETTINGS */}
            {previewFontFaceCss && (
              <style id="pt-admin-custom-font-faces">{previewFontFaceCss}</style>
            )}
            <div className="grid gap-4 border-t border-hairline pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-heading">Website Typography</h2>
                  <p className="mt-0.5 text-xs text-ink-3">
                    Pick a built-in Google Font, type a family name, or add your own custom font
                    via file upload or URL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      typography: {
                        ...DEFAULT_SITE_TYPOGRAPHY,
                        customFonts: settings.typography?.customFonts ?? [],
                      },
                      colors: { ...DEFAULT_SITE_COLORS },
                    })
                  }
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-hairline bg-subtle px-3 text-xs font-medium text-ink-2 hover:border-gold hover:text-heading"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset Colors &amp; Fonts
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    {
                      key: 'headingFont',
                      label: 'Heading / Display Font',
                      presets: HEADING_FONT_PRESETS,
                      fallback: DEFAULT_SITE_TYPOGRAPHY.headingFont,
                    },
                    {
                      key: 'bodyFont',
                      label: 'Body Font',
                      presets: BODY_FONT_PRESETS,
                      fallback: DEFAULT_SITE_TYPOGRAPHY.bodyFont,
                    },
                    {
                      key: 'uiFont',
                      label: 'UI / Button Font',
                      presets: UI_FONT_PRESETS,
                      fallback: DEFAULT_SITE_TYPOGRAPHY.uiFont,
                    },
                  ] as Array<{
                    key: 'headingFont' | 'bodyFont' | 'uiFont';
                    label: string;
                    presets: string[];
                    fallback: string;
                  }>
                ).map((field) => {
                  const val = settings.typography?.[field.key] ?? field.fallback;
                  const customNames = customFonts.map((f) => f.name);
                  const allKnown = [...customNames, ...field.presets];
                  const patchTypo = (nextVal: string) =>
                    setSettings({
                      ...settings,
                      typography: {
                        ...DEFAULT_SITE_TYPOGRAPHY,
                        ...(settings.typography ?? {}),
                        [field.key]: nextVal,
                      },
                    });
                  return (
                    <div key={field.key} className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">{field.label}</label>
                      <select
                        aria-label={`${field.label} preset`}
                        value={allKnown.includes(val) ? val : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') patchTypo(e.target.value);
                        }}
                        className="h-9 w-full border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                      >
                        {customFonts.length > 0 && (
                          <optgroup label="Your Custom Fonts">
                            {customFonts.map((f) => (
                              <option key={f.id} value={f.name}>
                                {f.name} ({getFontFormatLabel(f.format)})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Built-in Fonts">
                          {field.presets.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </optgroup>
                        <option value="__custom__">Custom font name…</option>
                      </select>
                      <input
                        type="text"
                        aria-label={`${field.label} custom name`}
                        value={val}
                        onChange={(e) => patchTypo(e.target.value)}
                        placeholder={field.fallback}
                        className="h-8 w-full border border-control bg-surface px-2.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                      />
                    </div>
                  );
                })}

                <div className="grid content-start gap-1.5">
                  <label htmlFor="base-font-size" className="text-xs font-medium text-heading">
                    Base Font Size (px)
                  </label>
                  <input
                    id="base-font-size"
                    type="number"
                    min={14}
                    max={20}
                    step={1}
                    value={settings.typography?.baseFontSizePx ?? DEFAULT_SITE_TYPOGRAPHY.baseFontSizePx}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        typography: {
                          ...DEFAULT_SITE_TYPOGRAPHY,
                          ...(settings.typography ?? {}),
                          baseFontSizePx: Number(e.target.value) || 16,
                        },
                      })
                    }
                    className="h-9 w-full border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                  />
                  <p className="text-[10px] text-ink-3">Range: 14px – 20px (default 16px)</p>
                </div>
              </div>

              {/* CUSTOM FONTS MANAGER (UPLOAD OR URL) */}
              <div className="grid gap-4 border border-hairline bg-subtle p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Type className="h-4 w-4 text-gold-ink" aria-hidden="true" />
                    <div>
                      <h3 className="text-xs font-semibold text-heading">
                        Custom Fonts (Upload File or Add by URL)
                      </h3>
                      <p className="text-[11px] text-ink-3">
                        Upload `.woff2`, `.woff`, `.ttf`, or `.otf` files (saved locally in demo
                        mode / CDN-ready), or paste a direct font or CSS stylesheet URL.
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex border border-hairline bg-surface p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setFontSourceTab('upload');
                        setFontError(null);
                      }}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-3 transition-colors ${
                        fontSourceTab === 'upload'
                          ? 'bg-[#122A55] font-medium text-white'
                          : 'text-ink-2 hover:text-heading'
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFontSourceTab('url');
                        setFontError(null);
                      }}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-3 transition-colors ${
                        fontSourceTab === 'url'
                          ? 'bg-[#122A55] font-medium text-white'
                          : 'text-ink-2 hover:text-heading'
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Add by URL
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="grid gap-1">
                    <label htmlFor="custom-font-name" className="text-[11px] font-medium text-heading">
                      Font Family Name
                    </label>
                    <input
                      id="custom-font-name"
                      type="text"
                      value={fontNameInput}
                      onChange={(e) => setFontNameInput(e.target.value)}
                      placeholder="Auto-detected from file or URL (e.g. Editorial Display)"
                      className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                    />
                  </div>
                  <div className="grid gap-1">
                    <label htmlFor="custom-font-apply" className="text-[11px] font-medium text-heading">
                      Apply Immediately To
                    </label>
                    <select
                      id="custom-font-apply"
                      value={fontApplyTarget}
                      onChange={(e) =>
                        setFontApplyTarget(
                          e.target.value as 'none' | 'headingFont' | 'bodyFont' | 'uiFont'
                        )
                      }
                      className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                    >
                      <option value="headingFont">Headings / Display Font</option>
                      <option value="bodyFont">Body Font</option>
                      <option value="uiFont">UI / Button Font</option>
                      <option value="none">Just add to custom font list</option>
                    </select>
                  </div>
                </div>

                {fontSourceTab === 'upload' ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setFontDragging(true);
                    }}
                    onDragLeave={() => setFontDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setFontDragging(false);
                      void handleFontFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`flex flex-col items-center justify-center gap-2 border border-dashed px-4 py-6 text-center transition-colors ${
                      fontDragging
                        ? 'border-rose bg-rose/10'
                        : 'border-control bg-surface hover:border-gold'
                    }`}
                  >
                    <Upload className="h-5 w-5 text-gold-ink" aria-hidden="true" />
                    <p className="text-xs text-heading">
                      {fontBusy
                        ? 'Uploading font…'
                        : 'Drag and drop a font file here, or browse from your computer'}
                    </p>
                    <p className="text-[10px] text-ink-3">
                      Supported: `.woff2`, `.woff`, `.ttf`, `.otf` (up to 10 MB)
                    </p>
                    <input
                      ref={fontFileRef}
                      type="file"
                      accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
                      aria-label="Upload custom font file"
                      onChange={(e) => void handleFontFile(e.target.files?.[0])}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={fontBusy}
                      onClick={() => fontFileRef.current?.click()}
                      className="mt-1 inline-flex h-8 cursor-pointer items-center gap-1.5 bg-[#122A55] px-3.5 text-xs font-medium text-white hover:bg-[#B53555] disabled:opacity-60"
                    >
                      Choose Font File
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      aria-label="Custom font URL"
                      value={fontUrlInput}
                      onChange={(e) => {
                        const next = e.target.value;
                        setFontUrlInput(next);
                        if (!fontNameInput.trim()) {
                          const guess = deriveFontNameFromUrl(next);
                          if (guess) setFontNameInput(guess);
                        }
                      }}
                      placeholder="https://fonts.googleapis.com/css2?family=Cormorant+Infant:wght@400;600&display=swap or https://.../font.woff2"
                      className="h-9 flex-1 border border-control bg-surface px-2.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddFontUrl}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555]"
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Font URL
                    </button>
                  </div>
                )}

                {fontError && (
                  <p role="alert" className="border border-error/40 bg-error/10 px-3 py-2 text-xs text-error">
                    {fontError}
                  </p>
                )}

                {customFonts.length > 0 && (
                  <div className="grid gap-2 border-t border-hairline pt-3">
                    <p className="text-[11px] font-medium text-ink-2">
                      Saved Custom Fonts ({customFonts.length})
                    </p>
                    <div className="grid gap-2">
                      {customFonts.map((font) => {
                        const activeHeading =
                          settings.typography?.headingFont?.toLowerCase() ===
                          font.name.toLowerCase();
                        const activeBody =
                          settings.typography?.bodyFont?.toLowerCase() === font.name.toLowerCase();
                        const activeUi =
                          settings.typography?.uiFont?.toLowerCase() === font.name.toLowerCase();
                        return (
                          <div
                            key={font.id}
                            className="flex flex-wrap items-center justify-between gap-3 border border-hairline bg-surface px-3 py-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="truncate text-lg leading-tight text-heading"
                                  style={{ fontFamily: `"${font.name}", Georgia, serif` }}
                                >
                                  {font.name}
                                </span>
                                <span className="bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-2">
                                  {font.sourceType === 'upload' ? 'Uploaded' : 'URL'} ·{' '}
                                  {getFontFormatLabel(font.format)}
                                </span>
                                {font.sizeBytes && (
                                  <span className="text-[10px] text-ink-3">
                                    {formatFileSize(font.sizeBytes)}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate font-mono text-[10px] text-ink-3">
                                {font.fileName || font.url}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {(
                                [
                                  ['headingFont', 'Heading', activeHeading],
                                  ['bodyFont', 'Body', activeBody],
                                  ['uiFont', 'UI', activeUi],
                                ] as const
                              ).map(([slot, label, active]) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => applyCustomFontToSlot(slot, font.name)}
                                  className={`h-7 cursor-pointer border px-2 text-[11px] font-medium transition-colors ${
                                    active
                                      ? 'border-[#B53555] bg-[#B53555] text-white'
                                      : 'border-hairline bg-subtle text-ink-2 hover:border-gold hover:text-heading'
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                              <button
                                type="button"
                                title={`Remove ${font.name}`}
                                onClick={() => void handleRemoveCustomFont(font)}
                                className="inline-grid h-7 w-7 cursor-pointer place-items-center border border-hairline text-ink-3 hover:border-error hover:text-error"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* WEBSITE BRAND COLORS */}
            <div className="grid gap-5 border-t border-hairline pt-6">
              <div>
                <h2 className="text-sm font-semibold text-heading">Website Brand Colors</h2>
                <p className="mt-0.5 text-xs text-ink-3">
                  Customize shared brand accents plus separate Light Mode and Dark Mode surfaces.
                  Use the color picker or type HEX, RGB, HSL, OKLCH, or named CSS colors.
                </p>
              </div>

              <div className="grid gap-2">
                <p className="text-[11px] font-semibold text-ink-2">Brand Accents (Light &amp; Dark)</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ['navy', 'Primary Navy', DEFAULT_SITE_COLORS.navy],
                      ['rose', 'Accent Rose', DEFAULT_SITE_COLORS.rose],
                      ['roseDeep', 'Button Hover / Strong Accent', DEFAULT_SITE_COLORS.roseDeep],
                      ['gold', 'Secondary Gold', DEFAULT_SITE_COLORS.gold],
                    ] as Array<[keyof SiteColorSettings, string, string]>
                  ).map(([key, label, fallback]) => (
                    <ColorField
                      key={key}
                      label={label}
                      value={settings.colors?.[key] ?? fallback}
                      fallbackHex={fallback}
                      showPalette={false}
                      onChange={(nextVal) =>
                        setSettings({
                          ...settings,
                          colors: {
                            ...DEFAULT_SITE_COLORS,
                            ...(settings.colors ?? {}),
                            [key]: nextVal || fallback,
                          },
                        })
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-2">
                  <Sun className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                  Light Mode Surfaces &amp; Text
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ['background', 'Page Background', DEFAULT_SITE_COLORS.background],
                      ['surface', 'Card Surface', DEFAULT_SITE_COLORS.surface],
                      ['text', 'Main Text', DEFAULT_SITE_COLORS.text],
                      ['mutedText', 'Secondary Text', DEFAULT_SITE_COLORS.mutedText],
                    ] as Array<[keyof SiteColorSettings, string, string]>
                  ).map(([key, label, fallback]) => (
                    <ColorField
                      key={key}
                      label={label}
                      value={settings.colors?.[key] ?? fallback}
                      fallbackHex={fallback}
                      showPalette={false}
                      onChange={(nextVal) =>
                        setSettings({
                          ...settings,
                          colors: {
                            ...DEFAULT_SITE_COLORS,
                            ...(settings.colors ?? {}),
                            [key]: nextVal || fallback,
                          },
                        })
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-2">
                  <Moon className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                  Dark Mode Surfaces &amp; Text
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ['darkBackground', 'Dark Background', DEFAULT_SITE_COLORS.darkBackground],
                      ['darkSurface', 'Dark Card Surface', DEFAULT_SITE_COLORS.darkSurface],
                      ['darkText', 'Dark Main Text', DEFAULT_SITE_COLORS.darkText],
                      ['darkMutedText', 'Dark Secondary Text', DEFAULT_SITE_COLORS.darkMutedText],
                    ] as Array<[keyof SiteColorSettings, string, string]>
                  ).map(([key, label, fallback]) => (
                    <ColorField
                      key={key}
                      label={label}
                      value={settings.colors?.[key] ?? fallback}
                      fallbackHex={fallback}
                      showPalette={false}
                      onChange={(nextVal) =>
                        setSettings({
                          ...settings,
                          colors: {
                            ...DEFAULT_SITE_COLORS,
                            ...(settings.colors ?? {}),
                            [key]: nextVal || fallback,
                          },
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* LIVE BRAND PREVIEW — LIGHT & DARK */}
            {(() => {
              const pTypo = { ...DEFAULT_SITE_TYPOGRAPHY, ...(settings.typography ?? {}) };
              const pColors = { ...DEFAULT_SITE_COLORS, ...(settings.colors ?? {}) };
              const modes: Array<'light' | 'dark'> =
                brandPreviewTheme === 'both' ? ['light', 'dark'] : [brandPreviewTheme];
              const basePx = Math.min(20, Math.max(14, pTypo.baseFontSizePx || 16));

              return (
                <div className="grid gap-3 border-t border-hairline pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-heading">Live Brand Preview</h2>
                      <p className="text-xs text-ink-3">
                        Updates instantly in both Light and Dark Mode as you edit fonts, logos, or
                        colors.
                      </p>
                    </div>
                    <PreviewThemeToggle
                      value={brandPreviewTheme}
                      onChange={setBrandPreviewTheme}
                      compact
                    />
                  </div>

                  <div
                    className={`grid gap-4 ${
                      modes.length === 2 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {modes.map((mode) => {
                      const isDark = mode === 'dark';
                      const bg = isDark ? pColors.darkBackground : pColors.background;
                      const surface = isDark ? pColors.darkSurface : pColors.surface;
                      const text = isDark ? pColors.darkText : pColors.text;
                      const muted = isDark ? pColors.darkMutedText : pColors.mutedText;
                      const headingCol = isDark ? pColors.darkText : pColors.navy;
                      const accentCol = isDark ? '#EC7A96' : pColors.roseDeep;
                      const goldCol = isDark ? '#DFB572' : pColors.gold;
                      const btnBg = isDark ? '#FAF8F5' : pColors.navy;
                      const btnInk = isDark ? '#1A1918' : '#FAF8F5';
                      const hairline = isDark
                        ? 'rgba(242, 237, 228, 0.14)'
                        : 'rgba(26, 25, 24, 0.12)';
                      const topLogo = isDark ? settings.logos.white : settings.logos.black;

                      return (
                        <div
                          key={mode}
                          data-theme={mode}
                          aria-label={`Live brand preview (${mode} mode)`}
                          className="flex flex-col overflow-hidden border border-hairline"
                          style={{
                            backgroundColor: bg,
                            color: text,
                            fontFamily: `"${pTypo.bodyFont}", Georgia, serif`,
                            fontSize: `${basePx}px`,
                          }}
                        >
                          {/* Mode Badge Strip */}
                          <div
                            className="flex items-center justify-between border-b px-4 py-2 text-[11px] font-medium"
                            style={{
                              borderColor: hairline,
                              fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif`,
                              color: muted,
                            }}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {isDark ? (
                                <Moon className="h-3.5 w-3.5" style={{ color: goldCol }} aria-hidden="true" />
                              ) : (
                                <Sun className="h-3.5 w-3.5" style={{ color: goldCol }} aria-hidden="true" />
                              )}
                              {isDark ? 'Dark Mode' : 'Light Mode'}
                            </span>
                            <span className="text-[10px] opacity-80">
                              Base {basePx}px
                            </span>
                          </div>

                          {/* Mini Unscrolled & Floating Navbar Showcase */}
                          <div className="grid gap-3 p-4 pb-2">
                            <div className="flex items-center justify-between px-1">
                              <span
                                className="text-[11px]"
                                style={{
                                  color: muted,
                                  fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif`,
                                }}
                              >
                                Collections
                              </span>
                              <img
                                src={topLogo}
                                alt={`${mode} header logo`}
                                className="h-9 w-9 object-contain"
                              />
                              <span
                                className="text-[11px]"
                                style={{
                                  color: muted,
                                  fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif`,
                                }}
                              >
                                Inquire
                              </span>
                            </div>

                            <div className="mx-auto flex w-full max-w-sm items-center justify-between rounded-[20px] border border-[#B47C2E]/35 bg-[#FAF8F5]/95 px-4 py-2 text-[#122A55] shadow-sm">
                              <span
                                className="text-[10px] font-medium"
                                style={{ fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif` }}
                              >
                                About
                              </span>
                              <img
                                src={settings.logos.color}
                                alt="Scrolled color logo"
                                className="h-7 w-7 object-contain"
                              />
                              <span
                                className="text-[10px] font-medium"
                                style={{ fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif` }}
                              >
                                Menu
                              </span>
                            </div>
                          </div>

                          {/* Sample Surface Card */}
                          <div className="flex-1 p-4">
                            <div
                              className="border p-5"
                              style={{ backgroundColor: surface, borderColor: hairline }}
                            >
                              <h3
                                className="text-3xl leading-tight font-normal"
                                style={{
                                  color: headingCol,
                                  fontFamily: `"${pTypo.headingFont}", Georgia, serif`,
                                }}
                              >
                                <BrandHeadingText text={settings.brandName || 'Purse TIME'} />
                              </h3>
                              <p
                                className="mt-2 max-w-[46ch] text-sm leading-relaxed"
                                style={{ color: muted }}
                              >
                                Browse authentic handbags with clear photos, honest condition notes,
                                and direct email replies.
                              </p>
                              <div className="mt-4 flex flex-wrap items-center gap-4">
                                <span
                                  className="inline-flex h-9 items-center px-4 text-xs font-medium"
                                  style={{
                                    backgroundColor: btnBg,
                                    color: btnInk,
                                    fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif`,
                                  }}
                                >
                                  Browse all bags
                                </span>
                                <span
                                  className="text-xs font-medium underline underline-offset-4"
                                  style={{
                                    color: accentCol,
                                    textDecorationColor: goldCol,
                                    fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif`,
                                  }}
                                >
                                  Send an inquiry
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Mini Night Footer Bar */}
                          <div
                            className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-white"
                            style={{ backgroundColor: pColors.navy }}
                          >
                            <div className="flex items-center gap-2">
                              <img
                                src={settings.logos.white}
                                alt="Footer white logo"
                                className="h-7 w-7 object-contain"
                              />
                              <span
                                className="text-lg leading-none"
                                style={{ fontFamily: `"${pTypo.headingFont}", Georgia, serif` }}
                              >
                                <BrandHeadingText text={settings.brandName || 'Purse TIME'} />
                              </span>
                            </div>
                            <span
                              className="text-[10px] text-white/75"
                              style={{ fontFamily: `"${pTypo.uiFont}", system-ui, sans-serif` }}
                            >
                              {settings.copyright || '© 2026 Purse TIME'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {tab === 'navigation' && (
          <div className="grid gap-5">
            <div>
              <h2 className="text-sm font-semibold text-heading">
                Visual Navigation Editors
              </h2>
              <p className="mt-1 text-xs text-ink-2">
                Edit your website header, side/mobile menu, nested dropdown groups, and footer links
                visually—no coding required.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  title: 'Header Navigation & Logo',
                  desc: 'Update top bar links, nested dropdowns, menu toggle, and scrolled/dark logo variants.',
                  to: `${prefix}/elements?tab=header`,
                  icon: LayoutTemplate,
                },
                {
                  title: 'Side / Mobile Menu',
                  desc: 'Customize drawer width, surface theme colors, nested link groups, intro copy, and CTA button.',
                  to: `${prefix}/elements?tab=menu`,
                  icon: PanelRight,
                },
                {
                  title: 'Website Footer & Links',
                  desc: 'Manage footer columns, tagline, copyright text, legal disclaimer, and logo visibility.',
                  to: `${prefix}/elements?tab=footer`,
                  icon: PanelBottom,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.title}
                    to={card.to}
                    className="group flex flex-col justify-between border border-hairline bg-subtle p-4 transition-colors hover:border-gold"
                  >
                    <div>
                      <span className="inline-grid h-9 w-9 place-items-center border border-hairline bg-surface text-gold-ink">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 text-sm font-semibold text-heading group-hover:text-accent-ink">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-2">{card.desc}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-ink">
                      Open Visual Editor <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>

            <details className="border border-hairline bg-bg">
              <summary className="cursor-pointer px-4 py-3 text-xs font-medium text-ink-2 hover:text-heading">
                Developer Fallback: View or Edit Raw Legacy Navigation JSON
              </summary>
              <div className="grid gap-2 border-t border-hairline p-4">
                <p className="text-[11px] text-ink-3">
                  Only used as a fallback if a global header/menu/footer is unavailable. Use{' '}
                  <code className="font-mono">&quot;action&quot;: &quot;open_inquiry&quot;</code> on
                  any link to trigger the Contact modal.
                </p>
                <textarea
                  rows={14}
                  spellCheck={false}
                  value={navJson}
                  onChange={(e) => setNavJson(e.target.value)}
                  className="w-full resize-y border border-control bg-[#1A1918] p-3 font-mono text-xs leading-relaxed text-[#F2EDE4] focus:border-rose focus:outline-none"
                />
              </div>
            </details>
          </div>
        )}

        {tab === 'seo' && (
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Canonical Site Origin URL</label>
              <input
                type="url"
                value={settings.siteUrl ?? ''}
                onChange={(e) => setSettings({ ...settings, siteUrl: e.target.value })}
                placeholder="https://pursetime.example.com"
                className={inputCls}
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Default Title Suffix</label>
              <input
                value={settings.defaultSeoTitleSuffix ?? ' | Purse TIME'}
                onChange={(e) =>
                  setSettings({ ...settings, defaultSeoTitleSuffix: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <ImageUrlField
              label="Default Social Share Image URL"
              value={settings.defaultOgImage ?? ''}
              onChange={(url) => setSettings({ ...settings, defaultOgImage: url })}
              previewClassName="h-36"
            />
          </div>
        )}

        {tab === 'analytics' &&
          (!canEditCustomJs ? (
            <div className="flex items-start gap-2.5 border border-hairline bg-subtle p-4 text-xs text-ink-2">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" />
              <p>
                Analytics, Pixel, and CRM integrations are restricted to the <strong>Admin</strong>{' '}
                role.
              </p>
            </div>
          ) : (
            <div className="grid gap-5">
              <div className="border border-hairline bg-subtle p-4 text-xs leading-relaxed text-ink-2">
                <p className="font-semibold text-heading">
                  First-Party Pixel + GA4 &amp; CRM Event Bridge
                </p>
                <p className="mt-1">
                  Storefront events (<code className="font-mono">page_view</code>,{' '}
                  <code className="font-mono">view_item</code>,{' '}
                  <code className="font-mono">select_item</code>,{' '}
                  <code className="font-mono">begin_inquiry</code>,{' '}
                  <code className="font-mono">generate_lead</code>) are automatically dispatched to
                  your Overview dashboard, <code className="font-mono">window.dataLayer</code> /{' '}
                  <code className="font-mono">gtag</code> (GA4), Meta Pixel{' '}
                  <code className="font-mono">fbq</code>, HubSpot{' '}
                  <code className="font-mono">_hsq</code>, Segment{' '}
                  <code className="font-mono">analytics.track</code>, and{' '}
                  <code className="font-mono">window.PurseTimeEvents</code> without sending PII to
                  third-party ad layers.
                </p>
              </div>

              <div className="grid gap-3">
                <label className="flex cursor-pointer items-center justify-between border border-hairline bg-subtle p-3.5 text-xs">
                  <span className="font-medium text-heading">
                    Enable first-party event tracking (powers Admin Overview analytics)
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.tracking?.firstPartyEnabled ?? true}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          firstPartyEnabled: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-[#B53555]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between border border-hairline bg-subtle p-3.5 text-xs">
                  <span className="font-medium text-heading">
                    Enable 1×1 GIF pixel fallback (/api/analytics/pixel.gif)
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.tracking?.pixelFallbackEnabled ?? true}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          pixelFallbackEnabled: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-[#B53555]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between border border-hairline bg-subtle p-3.5 text-xs">
                  <span className="font-medium text-heading">
                    Respect browser Do Not Track (DNT) header
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.tracking?.respectDnt)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          respectDnt: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-[#B53555]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-hairline pt-4 md:grid-cols-3">
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">GA4 Measurement ID</label>
                  <input
                    value={settings.tracking?.ga4MeasurementId ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          ga4MeasurementId: e.target.value,
                        },
                      })
                    }
                    placeholder="G-XXXXXXXXXX"
                    className={inputCls}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">
                    Google Tag Manager ID
                  </label>
                  <input
                    value={settings.tracking?.gtmContainerId ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          gtmContainerId: e.target.value,
                        },
                      })
                    }
                    placeholder="GTM-XXXXXXX"
                    className={inputCls}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">Meta Pixel ID</label>
                  <input
                    value={settings.tracking?.metaPixelId ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          metaPixelId: e.target.value,
                        },
                      })
                    }
                    placeholder="123456789012345"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-hairline pt-4 md:grid-cols-3">
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">CRM Provider</label>
                  <select
                    value={settings.tracking?.crmProvider ?? 'custom'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          crmProvider: e.target.value as
                            | 'custom'
                            | 'hubspot'
                            | 'segment'
                            | 'salesforce'
                            | 'zoho',
                        },
                      })
                    }
                    className={inputCls}
                  >
                    <option value="custom">Custom Webhook / Event Bus</option>
                    <option value="hubspot">HubSpot</option>
                    <option value="segment">Segment / RudderStack</option>
                    <option value="salesforce">Salesforce</option>
                    <option value="zoho">Zoho CRM</option>
                  </select>
                </div>
                <div className="grid gap-1.5 md:col-span-2">
                  <label className="text-xs font-medium text-heading">
                    Server-Side CRM Webhook URL (HTTPS only, hidden from public API)
                  </label>
                  <input
                    type="url"
                    value={settings.tracking?.crmWebhookUrl ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        tracking: {
                          ...settings.tracking,
                          crmWebhookUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="https://hooks.your-crm.com/pursetime-events"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">
                  CRM Webhook HMAC-SHA256 Signing Secret (optional)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={settings.tracking?.crmWebhookSecret ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      tracking: {
                        ...settings.tracking,
                        crmWebhookSecret: e.target.value,
                      },
                    })
                  }
                  placeholder="Used to sign X-PurseTime-Signature headers on outbound CRM payloads"
                  className={inputCls}
                />
              </div>
            </div>
          ))}

        {tab === 'scripts' &&
          (!canEditCustomJs ? (
            <div className="flex items-start gap-2.5 border border-hairline bg-subtle p-4 text-xs text-ink-2">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" />
              <p>
                Global Custom JavaScript is restricted to the <strong>Admin</strong> role.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              <label className="flex cursor-pointer items-center justify-between border border-hairline bg-subtle p-3.5 text-xs">
                <span className="font-medium text-heading">
                  Enable site-wide Custom JS (runs on all pages unless overridden per page)
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.customScripts?.enabled)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      customScripts: { ...settings.customScripts, enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#B53555]"
                />
              </label>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">Global &lt;head&gt; Script</label>
                <textarea
                  rows={6}
                  spellCheck={false}
                  value={settings.customScripts?.head ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      customScripts: {
                        enabled: settings.customScripts?.enabled ?? false,
                        ...settings.customScripts,
                        head: e.target.value,
                      },
                    })
                  }
                  placeholder="// e.g. Google Analytics / Tag Manager snippet"
                  className="w-full resize-y border border-control bg-[#1A1918] p-3 font-mono text-xs text-[#F2EDE4] focus:border-rose focus:outline-none"
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">
                  Global Body-End Script (before &lt;/body&gt;)
                </label>
                <textarea
                  rows={6}
                  spellCheck={false}
                  value={settings.customScripts?.bodyEnd ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      customScripts: {
                        enabled: settings.customScripts?.enabled ?? false,
                        ...settings.customScripts,
                        bodyEnd: e.target.value,
                      },
                    })
                  }
                  className="w-full resize-y border border-control bg-[#1A1918] p-3 font-mono text-xs text-[#F2EDE4] focus:border-rose focus:outline-none"
                />
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
