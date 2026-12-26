import React from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import type { ElementBackgroundType, ElementThemeOverride } from '../../types/cms';
import { ColorField } from './ColorField';
import { MediaUrlField } from './MediaPickerModal';

interface ElementThemeEditorProps {
  value: ElementThemeOverride | undefined;
  onChange: (next: ElementThemeOverride) => void;
  title?: string;
}

const BG_OPTIONS: Array<{ value: ElementBackgroundType; label: string }> = [
  { value: 'inherit', label: 'Default' },
  { value: 'color', label: 'Color' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' },
];

const GRADIENT_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Ivory Glow', value: 'linear-gradient(135deg, #FAF8F4 0%, #EFE9DC 100%)' },
  { label: 'Navy Dusk', value: 'linear-gradient(135deg, #122A55 0%, #1E1C1A 100%)' },
  { label: 'Rose Velvet', value: 'linear-gradient(135deg, #B53555 0%, #122A55 100%)' },
  { label: 'Brass Silk', value: 'linear-gradient(135deg, #F6F1E6 0%, #D9C398 100%)' },
];

const THEME_PRESETS: Array<{ label: string; patch: Partial<ElementThemeOverride> }> = [
  {
    label: 'Ivory Cream',
    patch: {
      enabled: true,
      backgroundType: 'color',
      backgroundColor: '#FAF8F4',
      headingColor: '#122A55',
      textColor: '#2A2724',
      mutedTextColor: '#665F56',
      accentColor: '#B53555',
      borderColor: 'rgba(180, 124, 46, 0.35)',
    },
  },
  {
    label: 'Deep Navy',
    patch: {
      enabled: true,
      backgroundType: 'color',
      backgroundColor: '#122A55',
      headingColor: '#FAF8F4',
      textColor: '#E6E0D6',
      mutedTextColor: '#BEB5A8',
      accentColor: '#E2BA78',
      borderColor: 'rgba(226, 186, 120, 0.35)',
    },
  },
  {
    label: 'Obsidian',
    patch: {
      enabled: true,
      backgroundType: 'color',
      backgroundColor: '#1A1918',
      headingColor: '#FAF8F4',
      textColor: '#DDD6CB',
      mutedTextColor: '#A9A094',
      accentColor: '#D44A6C',
      borderColor: 'rgba(255, 255, 255, 0.16)',
    },
  },
];

/**
 * Per-element visual Theme & Background Override editor.
 * Allows editors to customize background (color, gradient, image, or video with overlay)
 * and override heading, body, muted, accent, and border colors using picker or CSS color text.
 */
export const ElementThemeEditor: React.FC<ElementThemeEditorProps> = ({
  value,
  onChange,
  title = 'Theme & Background Override',
}) => {
  const theme: ElementThemeOverride = value ?? { enabled: false, backgroundType: 'inherit' };
  const bgType: ElementBackgroundType = theme.backgroundType ?? 'inherit';
  const overlayPercent = Math.round(Math.min(1, Math.max(0, theme.overlayOpacity ?? 0.35)) * 100);

  const patch = (next: Partial<ElementThemeOverride>) => {
    onChange({ ...theme, ...next });
  };

  return (
    <div className="grid min-w-0 gap-3 border border-hairline bg-subtle p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5 text-gold-ink" />
          <span className="font-sans text-xs font-semibold text-heading">{title}</span>
        </div>
        {theme.enabled && (
          <button
            type="button"
            onClick={() => onChange({ enabled: false, backgroundType: 'inherit' })}
            className="inline-flex h-6 cursor-pointer items-center gap-1 px-1.5 text-[11px] text-ink-3 hover:text-error"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 border border-hairline bg-surface px-3 py-2">
        <span className="font-sans text-xs font-medium text-heading">
          Override Theme on This Element
        </span>
        <input
          type="checkbox"
          checked={Boolean(theme.enabled)}
          onChange={(e) => patch({ enabled: e.target.checked })}
          className="h-4 w-4 cursor-pointer accent-[#B53555]"
        />
      </label>

      {theme.enabled && (
        <div className="grid gap-4 pt-1">
          {/* Quick Presets */}
          <div className="grid gap-1.5">
            <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
              Quick Presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange({ ...theme, ...preset.patch })}
                  className="cursor-pointer border border-hairline bg-surface px-2.5 py-1 font-sans text-[11px] font-medium text-heading transition-colors hover:border-gold hover:bg-raised"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Background Type Selector */}
          <div className="grid gap-1.5">
            <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
              Background
            </span>
            <div className="flex flex-wrap gap-1 border border-control bg-surface p-1" role="group" aria-label="Background type">
              {BG_OPTIONS.map((opt) => {
                const active = bgType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ backgroundType: opt.value })}
                    className={`min-h-7 min-w-[58px] flex-1 cursor-pointer px-2 py-1 text-center font-sans text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#122A55] text-white'
                        : 'text-ink-2 hover:bg-subtle hover:text-heading'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {bgType === 'color' && (
            <ColorField
              label="Background Color"
              value={theme.backgroundColor}
              onChange={(val) => patch({ backgroundColor: val })}
              fallbackHex="#FAF8F4"
              helpText="Supports HEX, RGB/RGBA, HSL/HSLA, OKLCH, or named CSS colors."
            />
          )}

          {bgType === 'gradient' && (
            <div className="grid gap-2">
              <label className="grid gap-1">
                <span className="font-sans text-[11px] font-medium text-heading">CSS Gradient</span>
                <input
                  type="text"
                  value={theme.backgroundGradient ?? ''}
                  onChange={(e) => patch({ backgroundGradient: e.target.value })}
                  placeholder="linear-gradient(135deg, #122A55 0%, #1E1C1A 100%)"
                  className="h-9 border border-control bg-surface px-2.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => patch({ backgroundGradient: g.value })}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-hairline bg-surface px-2 py-1 text-[10px] text-ink-2 hover:border-gold hover:text-heading"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-3 w-5 border border-hairline"
                      style={{ background: g.value }}
                    />
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {bgType === 'image' && (
            <div className="grid gap-3 border border-hairline bg-surface p-3">
              <MediaUrlField
                kind="image"
                label="Background Image"
                value={theme.backgroundImageUrl ?? ''}
                onChange={(url) => patch({ backgroundImageUrl: url })}
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1">
                  <span className="font-sans text-[11px] font-medium text-heading">Fit</span>
                  <select
                    value={theme.backgroundSize ?? 'cover'}
                    onChange={(e) => patch({ backgroundSize: e.target.value })}
                    className="h-9 border border-control bg-surface px-2 text-xs text-ink focus:border-rose focus:outline-none"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </label>
                <label className="grid gap-1">
                  <span className="font-sans text-[11px] font-medium text-heading">Position</span>
                  <input
                    type="text"
                    value={theme.backgroundPosition ?? 'center'}
                    onChange={(e) => patch({ backgroundPosition: e.target.value })}
                    placeholder="center"
                    className="h-9 border border-control bg-surface px-2 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                  />
                </label>
              </div>
              <ColorField
                label="Fallback Color"
                value={theme.backgroundColor}
                onChange={(val) => patch({ backgroundColor: val })}
                fallbackHex="#1A1918"
                showPalette={false}
              />
            </div>
          )}

          {bgType === 'video' && (
            <div className="grid gap-3 border border-hairline bg-surface p-3">
              <MediaUrlField
                kind="video"
                label="Background Video (MP4 / WebM / OGG)"
                value={theme.backgroundVideoUrl ?? ''}
                onChange={(url) => patch({ backgroundVideoUrl: url })}
              />
              <MediaUrlField
                kind="image"
                label="Poster Image (optional)"
                value={theme.backgroundVideoPoster ?? ''}
                onChange={(url) => patch({ backgroundVideoPoster: url })}
              />
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 font-sans text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={theme.backgroundVideoMuted ?? true}
                    onChange={(e) => patch({ backgroundVideoMuted: e.target.checked })}
                    className="accent-[#B53555]"
                  />
                  Muted
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 font-sans text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={theme.backgroundVideoLoop ?? true}
                    onChange={(e) => patch({ backgroundVideoLoop: e.target.checked })}
                    className="accent-[#B53555]"
                  />
                  Loop continuously
                </label>
              </div>
              <ColorField
                label="Fallback Color"
                value={theme.backgroundColor}
                onChange={(val) => patch({ backgroundColor: val })}
                fallbackHex="#122A55"
                showPalette={false}
              />
            </div>
          )}

          {(bgType === 'image' || bgType === 'video') && (
            <div className="grid gap-2.5 border border-hairline bg-surface p-3">
              <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
                Readability Overlay
              </span>
              <ColorField
                label="Overlay Tint"
                value={theme.overlayColor ?? '#000000'}
                onChange={(val) => patch({ overlayColor: val })}
                fallbackHex="#000000"
                showPalette={false}
              />
              <label className="grid gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-heading">Overlay Opacity</span>
                  <span className="font-mono text-ink-3">{overlayPercent}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={overlayPercent}
                  onChange={(e) => patch({ overlayOpacity: Number(e.target.value) / 100 })}
                  className="w-full cursor-pointer accent-[#B53555]"
                />
              </label>
            </div>
          )}

          {/* Color Overrides */}
          <div className="grid gap-3 border-t border-hairline pt-3">
            <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
              Typography &amp; Accent Colors
            </span>
            <ColorField
              label="Heading Color"
              value={theme.headingColor}
              onChange={(val) => patch({ headingColor: val })}
              fallbackHex="#122A55"
            />
            <ColorField
              label="Body Text Color"
              value={theme.textColor}
              onChange={(val) => patch({ textColor: val })}
              fallbackHex="#2A2724"
            />
            <ColorField
              label="Muted / Secondary Text"
              value={theme.mutedTextColor}
              onChange={(val) => patch({ mutedTextColor: val })}
              fallbackHex="#665F56"
              showPalette={false}
            />
            <ColorField
              label="Accent / Link Color"
              value={theme.accentColor}
              onChange={(val) => patch({ accentColor: val })}
              fallbackHex="#B53555"
            />
            <ColorField
              label="Border / Divider Color"
              value={theme.borderColor}
              onChange={(val) => patch({ borderColor: val })}
              fallbackHex="#B47C2E"
              showPalette={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};
