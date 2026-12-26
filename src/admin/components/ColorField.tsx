import React from 'react';
import { RotateCcw } from 'lucide-react';

export interface ColorFieldProps {
  label: string;
  value: string | undefined;
  onChange: (next: string) => void;
  placeholder?: string;
  helpText?: string;
  fallbackHex?: string;
  showPalette?: boolean;
}

const BRAND_SWATCHES: Array<{ label: string; value: string }> = [
  { label: 'Ivory', value: '#FAF8F4' },
  { label: 'Cream', value: '#F4F1EA' },
  { label: 'Navy', value: '#122A55' },
  { label: 'Obsidian', value: '#1A1918' },
  { label: 'Rose', value: '#B53555' },
  { label: 'Brass', value: '#B47C2E' },
  { label: 'White', value: '#FFFFFF' },
];

const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  ivory: '#fffff0',
  cream: '#fffdd0',
  navy: '#000080',
  red: '#ff0000',
  blue: '#0000ff',
  green: '#008000',
  gray: '#808080',
  grey: '#808080',
  silver: '#c0c0c0',
  gold: '#ffd700',
  pink: '#ffc0cb',
  beige: '#f5f5dc',
  transparent: '#ffffff',
};

function toByteHex(n: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(n)));
  return clamped.toString(16).padStart(2, '0');
}

function hslToHex(hDeg: number, sPct: number, lPct: number): string {
  const h = ((hDeg % 360) + 360) % 360;
  const s = Math.max(0, Math.min(1, sPct / 100));
  const l = Math.max(0, Math.min(1, lPct / 100));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return `#${toByteHex((r + m) * 255)}${toByteHex((g + m) * 255)}${toByteHex((b + m) * 255)}`;
}

/** Best-effort conversion of HEX / RGB / HSL / named CSS colors to `#rrggbb` for `<input type="color">`. */
function cssColorToHex(raw: string | undefined, fallback = '#122A55'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const v = raw.trim().toLowerCase();
  if (!v) return fallback;

  if (NAMED_COLORS[v]) return NAMED_COLORS[v];

  // #rgb or #rrggbb or #rrggbbaa
  const hexMatch = v.match(/^#([0-9a-f]{3,8})$/);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3 || h.length === 4) {
      return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
    }
    if (h.length === 6 || h.length === 8) {
      return `#${h.slice(0, 6)}`;
    }
  }

  // rgb(...) / rgba(...)
  const rgbMatch = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (rgbMatch) {
    return `#${toByteHex(Number(rgbMatch[1]))}${toByteHex(Number(rgbMatch[2]))}${toByteHex(Number(rgbMatch[3]))}`;
  }

  // hsl(...) / hsla(...)
  const hslMatch = v.match(/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/);
  if (hslMatch) {
    return hslToHex(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
  }

  return fallback;
}

/**
 * Universal CMS color input: pairs a native visual color picker with a free-form text field
 * supporting HEX, RGB/RGBA, HSL/HSLA, OKLCH, or named CSS colors, plus a live swatch preview.
 */
export const ColorField: React.FC<ColorFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = '#122A55, rgb(...), hsl(...), oklch(...)',
  helpText,
  fallbackHex = '#122A55',
  showPalette = true,
}) => {
  const current = value ?? '';
  const pickerHex = cssColorToHex(current, fallbackHex);

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-sans text-[11px] font-medium text-heading">{label}</span>
        {current.trim() && (
          <button
            type="button"
            onClick={() => onChange('')}
            title={`Clear ${label}`}
            className="inline-flex h-5 cursor-pointer items-center gap-1 text-[10px] text-ink-3 hover:text-error"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            Clear
          </button>
        )}
      </div>

      <div className="flex items-stretch gap-1.5">
        <label
          title="Open color picker"
          className="relative h-9 w-9 shrink-0 cursor-pointer border border-control bg-[repeating-conic-gradient(#e5e5e5_0%_25%,#ffffff_0%_50%)] bg-[length:8px_8px]"
        >
          <span
            aria-hidden="true"
            className="block h-full w-full"
            style={{ background: current.trim() || 'transparent' }}
          />
          <input
            type="color"
            aria-label={`${label} picker`}
            value={pickerHex}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <input
          type="text"
          aria-label={label}
          value={current}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-9 min-w-0 flex-1 border border-control bg-surface px-2.5 font-mono text-[11px] text-ink placeholder:text-ink-3 focus:border-rose focus:outline-none"
        />
      </div>

      {showPalette && (
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`${label} quick colors`}>
          {BRAND_SWATCHES.map((swatch) => (
            <button
              key={swatch.value}
              type="button"
              title={`${swatch.label} (${swatch.value})`}
              onClick={() => onChange(swatch.value)}
              style={{ backgroundColor: swatch.value }}
              className={`h-4 w-4 cursor-pointer border transition-transform hover:scale-110 ${
                current.trim().toLowerCase() === swatch.value.toLowerCase()
                  ? 'border-rose outline-1 outline-offset-1 outline-rose'
                  : 'border-control'
              }`}
            />
          ))}
        </div>
      )}

      {helpText && <p className="font-sans text-[10px] leading-snug text-ink-3">{helpText}</p>}
    </div>
  );
};
