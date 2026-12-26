import type {
  MobileMenuDrawerWidth,
  MobileMenuFontStyle,
  MobileMenuThemePreset,
} from '../types/cms';

export interface ResolvedMenuPalette {
  bg: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  isLight: boolean;
}

export function resolveMenuPalette(opts: {
  themePreset?: MobileMenuThemePreset;
  backgroundColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
}): ResolvedMenuPalette {
  const preset = opts.themePreset ?? 'navy';

  if (preset === 'obsidian') {
    return {
      bg: '#1A1918',
      text: '#FAF8F5',
      muted: '#C4BCB2',
      accent: '#DFB572',
      border: 'rgba(242, 237, 228, 0.14)',
      isLight: false,
    };
  }

  if (preset === 'ivory') {
    return {
      bg: '#FAF8F5',
      text: '#122A55',
      muted: '#5A544C',
      accent: '#B53555',
      border: 'rgba(18, 42, 85, 0.14)',
      isLight: true,
    };
  }

  if (preset === 'custom') {
    const bg = opts.backgroundColor?.trim() || '#122A55';
    const text = opts.textColor?.trim() || '#FAF8F5';
    const muted = opts.mutedTextColor?.trim() || '#D4DCE8';
    const accent = opts.accentColor?.trim() || '#DFB572';
    return {
      bg,
      text,
      muted,
      accent,
      border: 'rgba(180, 124, 46, 0.3)',
      isLight: isHexLight(bg),
    };
  }

  return {
    bg: '#122A55',
    text: '#FAF8F5',
    muted: '#D4DCE8',
    accent: '#DFB572',
    border: 'rgba(180, 124, 46, 0.28)',
    isLight: false,
  };
}

function isHexLight(color: string): boolean {
  const hex = color.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

export function getDrawerWidthClass(width?: MobileMenuDrawerWidth): string {
  if (width === 'sm') return 'max-w-[380px]';
  if (width === 'lg') return 'max-w-[600px]';
  return 'max-w-[480px]';
}

export function getPrimaryLinkFontClass(
  fontStyle?: MobileMenuFontStyle,
  isDrawer = false
): string {
  if (fontStyle === 'serif') {
    return isDrawer
      ? 'font-serif text-xl font-normal tracking-[0.01em]'
      : 'font-serif text-[clamp(1.65rem,1.25rem+1.4vw,2.65rem)] font-normal tracking-[0.01em]';
  }
  if (fontStyle === 'sans') {
    return isDrawer
      ? 'font-sans text-base font-medium tracking-[0.04em] uppercase'
      : 'font-sans text-[clamp(1.15rem,1rem+0.9vw,1.75rem)] font-medium tracking-[0.06em] uppercase';
  }
  return isDrawer
    ? 'font-script text-3xl font-normal'
    : 'font-script text-[clamp(2.25rem,1.6rem+2.2vw,3.75rem)] font-normal';
}
