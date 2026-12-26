import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type { BrandLogoConfig, LogoDisplayMode } from '../../types/cms';
import { MediaPickerModal } from './MediaPickerModal';

interface LogoConfigEditorProps {
  slot: 'header' | 'footer' | 'menu';
  value: BrandLogoConfig | undefined;
  onChange: (next: BrandLogoConfig | undefined) => void;
  /** When true (used inside per-page OverrideControl), adds an "Inherit from layout" choice */
  allowInherit?: boolean;
  compact?: boolean;
}

const PRESET_LOGOS = [
  { label: 'Color Emblem', url: '/assets/logo/purse-time-logo-color-512.png' },
  { label: 'White Emblem', url: '/assets/logo/purse-time-logo-white-512.png' },
  { label: 'Black Emblem', url: '/assets/logo/purse-time-logo-black-512.png' },
];

/**
 * Visual branding & logo handling editor for Headers, Footers, Mobile/Side Menus,
 * and per-page custom overrides.
 */
export const LogoConfigEditor: React.FC<LogoConfigEditorProps> = ({
  slot,
  value,
  onChange,
  allowInherit = false,
  compact = false,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const effectiveMode: LogoDisplayMode | 'inherit' =
    allowInherit && !value ? 'inherit' : (value?.mode ?? 'site_default');

  const current: BrandLogoConfig = value ?? {
    mode: 'site_default',
    showBrandText: slot !== 'header',
  };

  const patch = (partial: Partial<BrandLogoConfig>) => {
    onChange({
      ...current,
      ...partial,
    });
  };

  const handleModeChange = (next: LogoDisplayMode | 'inherit') => {
    if (next === 'inherit') {
      onChange(undefined);
      return;
    }
    onChange({
      ...current,
      mode: next,
      showBrandText: current.showBrandText ?? slot !== 'header',
    });
  };

  const inputCls =
    'h-8 w-full border border-control bg-bg px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none';

  return (
    <div className="grid gap-3 border border-hairline bg-subtle/50 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
          <ImageIcon className="h-3.5 w-3.5 text-gold-ink" />
          {allowInherit ? 'Page-Specific Logo Handling' : 'Branding & Logo Handling'}
        </span>
        <span className="text-[10px] text-ink-3 capitalize">
          {effectiveMode === 'inherit'
            ? 'From layout'
            : effectiveMode.replace('_', ' ')}
        </span>
      </div>

      <div className="grid gap-1">
        <label className="text-[11px] font-medium text-ink-2">Logo Display Mode</label>
        <select
          value={effectiveMode}
          onChange={(e) => handleModeChange(e.target.value as LogoDisplayMode | 'inherit')}
          aria-label="Logo display mode"
          className="h-9 w-full border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
        >
          {allowInherit && <option value="inherit">Use Chosen Layout&apos;s Logo</option>}
          <option value="site_default">Site Default Purse TIME Logo</option>
          <option value="custom_image">Custom Logo Image (URL)</option>
          <option value="text_only">Brand Wordmark Only (Text)</option>
          <option value="hidden">Hide Logo</option>
        </select>
      </div>

      {effectiveMode === 'custom_image' && (
        <div className="grid gap-2.5 border-t border-hairline pt-2.5">
          <div className="grid gap-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-ink-2">
                {slot === 'header'
                  ? 'Primary Custom Logo URL (Light / Default)'
                  : 'Custom Logo Image URL'}
              </label>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-6 cursor-pointer items-center gap-1 border border-control bg-surface px-2 text-[10px] font-medium text-heading hover:border-rose hover:text-accent-ink"
              >
                <ImageIcon className="h-3 w-3 text-gold-ink" aria-hidden="true" />
                Choose from Library
              </button>
            </div>
            <input
              type="url"
              value={current.logoUrl ?? ''}
              onChange={(e) => patch({ mode: 'custom_image', logoUrl: e.target.value })}
              placeholder="/assets/logo/purse-time-logo-color-512.png or https://..."
              className={inputCls}
            />
            <div className="flex flex-wrap gap-1 pt-0.5">
              {PRESET_LOGOS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => patch({ mode: 'custom_image', logoUrl: preset.url })}
                  className="cursor-pointer border border-hairline bg-surface px-2 py-0.5 text-[10px] text-ink-2 hover:border-gold hover:text-heading"
                >
                  Use {preset.label}
                </button>
              ))}
            </div>
            <MediaPickerModal
              open={pickerOpen}
              selectedUrl={current.logoUrl}
              onSelect={(url) => patch({ mode: 'custom_image', logoUrl: url })}
              onClose={() => setPickerOpen(false)}
            />
          </div>

          {current.logoUrl?.trim() && (
            <div className="flex items-center gap-3 border border-hairline bg-[#1A1918]/10 p-2">
              <img
                src={current.logoUrl}
                alt={current.logoAlt || 'Custom logo preview'}
                className="h-10 w-10 shrink-0 border border-hairline bg-surface object-contain p-1"
              />
              <span className="truncate font-mono text-[10px] text-ink-2">
                {current.logoUrl}
              </span>
            </div>
          )}

          {slot === 'header' && !compact && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">
                  Dark Mode Logo URL <span className="text-ink-3">(optional)</span>
                </label>
                <input
                  type="url"
                  value={current.logoDarkUrl ?? ''}
                  onChange={(e) => patch({ mode: 'custom_image', logoDarkUrl: e.target.value })}
                  placeholder="Falls back to primary logo"
                  className={inputCls}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">
                  Scrolled Floating Logo URL <span className="text-ink-3">(optional)</span>
                </label>
                <input
                  type="url"
                  value={current.logoScrollUrl ?? ''}
                  onChange={(e) => patch({ mode: 'custom_image', logoScrollUrl: e.target.value })}
                  placeholder="Falls back to primary logo"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {!compact && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">
                  Logo Alt Text <span className="text-ink-3">(optional)</span>
                </label>
                <input
                  type="text"
                  value={current.logoAlt ?? ''}
                  onChange={(e) => patch({ mode: 'custom_image', logoAlt: e.target.value })}
                  placeholder="Defaults to Brand Name"
                  className={inputCls}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-ink-2">
                  Logo Link Destination <span className="text-ink-3">(optional)</span>
                </label>
                <input
                  type="text"
                  value={current.logoHref ?? ''}
                  onChange={(e) => patch({ mode: 'custom_image', logoHref: e.target.value })}
                  placeholder="/ (Home)"
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {(slot === 'footer' || slot === 'menu') &&
        (effectiveMode === 'site_default' || effectiveMode === 'custom_image') && (
          <label className="flex cursor-pointer items-center justify-between gap-2 border border-hairline bg-surface px-2.5 py-2 text-xs text-heading">
            <span className="font-medium">Show Brand Name Alongside Logo</span>
            <input
              type="checkbox"
              checked={current.showBrandText ?? true}
              onChange={(e) => patch({ showBrandText: e.target.checked })}
              className="h-4 w-4 accent-[#B53555]"
            />
          </label>
        )}
    </div>
  );
};
