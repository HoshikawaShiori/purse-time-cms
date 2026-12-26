import type {
  CustomFontAsset,
  SiteColorSettings,
  SiteSettings,
  SiteTypographySettings,
} from '../types/site';

export const DEFAULT_SITE_TYPOGRAPHY: Required<
  Omit<SiteTypographySettings, 'customFonts'>
> = {
  headingFont: 'Pinyon Script',
  bodyFont: 'Newsreader',
  uiFont: 'Fira Sans',
  baseFontSizePx: 16,
};

export const DEFAULT_SITE_COLORS: Required<SiteColorSettings> = {
  navy: '#122A55',
  rose: '#D44A6C',
  roseDeep: '#B53555',
  gold: '#B47C2E',
  background: '#FAF8F5',
  surface: '#FFFFFF',
  text: '#1A1918',
  mutedText: '#4E4A45',
  darkBackground: '#1A1918',
  darkSurface: '#22211F',
  darkText: '#F2EDE4',
  darkMutedText: '#B8B1A6',
};

export const HEADING_FONT_PRESETS = [
  'Pinyon Script',
  'Playfair Display',
  'Cormorant Garamond',
  'Libre Baskerville',
  'Newsreader',
  'Dancing Script',
  'DM Serif Display',
  'Inter',
];

export const BODY_FONT_PRESETS = [
  'Newsreader',
  'Lora',
  'Source Serif 4',
  'Inter',
  'Work Sans',
  'DM Sans',
  'Fira Sans',
  'Merriweather',
];

export const UI_FONT_PRESETS = [
  'Fira Sans',
  'Inter',
  'DM Sans',
  'Work Sans',
  'Plus Jakarta Sans',
  'IBM Plex Sans',
  'Source Sans 3',
];

const ALREADY_LOADED_FONTS = new Set(['Pinyon Script', 'Newsreader', 'Fira Sans', 'Fira Code']);
const SYSTEM_FONTS = new Set([
  'system-ui',
  'sans-serif',
  'serif',
  'monospace',
  'cursive',
  'georgia',
  'arial',
  'helvetica',
  'times new roman',
]);

function cleanCssVal(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/[;{}<>]|expression\s*\(|javascript:/i.test(trimmed)) return '';
  return trimmed;
}

function cleanFontName(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().replace(/['";{}<>\\]/g, '');
}

function quoteFontStack(fontName: string, fallback: string): string {
  const cleaned = cleanFontName(fontName);
  if (!cleaned) return fallback;
  return `"${cleaned}", ${fallback}`;
}

function cssUrlSafe(url: string): string {
  return url.replace(/["'()\\\r\n]/g, (ch) => encodeURIComponent(ch));
}

/**
 * Generates a Google Fonts stylesheet URL for any built-in/typed non-default fonts
 * that are NOT already declared via `typography.customFonts`.
 */
export function getGoogleFontsUrl(typography?: SiteTypographySettings): string | null {
  if (!typography) return null;
  const customNames = new Set(
    (typography.customFonts ?? [])
      .map((f) => cleanFontName(f.name).toLowerCase())
      .filter(Boolean)
  );
  const families: string[] = [];
  const candidates = [typography.headingFont, typography.bodyFont, typography.uiFont];
  const seen = new Set<string>();

  candidates.forEach((raw) => {
    const name = cleanFontName(raw);
    if (!name) return;
    const lower = name.toLowerCase();
    if (ALREADY_LOADED_FONTS.has(name)) return;
    if (SYSTEM_FONTS.has(lower)) return;
    if (customNames.has(lower)) return;
    if (seen.has(lower)) return;
    seen.add(lower);
    families.push(`family=${encodeURIComponent(name).replace(/%20/g, '+')}:wght@400;500;600;700`);
  });

  if (families.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
}

/**
 * Returns stylesheet URLs registered via Custom Fonts (e.g. Google Fonts CSS, Fontshare, Typekit).
 */
export function getCustomFontStylesheetUrls(customFonts?: CustomFontAsset[]): string[] {
  if (!customFonts || customFonts.length === 0) return [];
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const font of customFonts) {
    if (font.format !== 'stylesheet') continue;
    const url = font.url?.trim();
    if (!url || seen.has(url)) continue;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) continue;
    seen.add(url);
    urls.push(url);
  }
  return urls;
}

/**
 * Builds `@font-face` rules for uploaded or direct-URL custom fonts (`.woff2`, `.woff`, `.ttf`, `.otf`).
 */
export function buildCustomFontFaceCss(
  customFonts: CustomFontAsset[] | undefined,
  resolvedUrlMap: Record<string, string>
): string {
  if (!customFonts || customFonts.length === 0) return '';
  const blocks: string[] = [];

  for (const font of customFonts) {
    if (font.format === 'stylesheet') continue;
    const family = cleanFontName(font.name);
    const resolvedUrl = (resolvedUrlMap[font.id] ?? font.url ?? '').trim();
    if (!family || !resolvedUrl || resolvedUrl.startsWith('idb://')) continue;
    const formatDecl = font.format ? ` format("${font.format}")` : '';
    blocks.push(
      `@font-face {\n  font-family: "${family}";\n  src: url("${cssUrlSafe(resolvedUrl)}")${formatDecl};\n  font-weight: 100 900;\n  font-style: normal;\n  font-display: swap;\n}`
    );
  }

  return blocks.join('\n');
}

/**
 * Builds scoped `:root`, `[data-theme="light"]`, and `[data-theme="dark"]` CSS overrides
 * from Website Brand Settings so BOTH automatic `prefers-color-scheme` and explicit
 * Light/Dark previews stay 100% synchronized.
 */
export function buildSiteThemeCss(settings?: SiteSettings | null): string {
  if (!settings) return '';
  const t = settings.typography;
  const c = settings.colors;
  const rootDecls: string[] = [];
  const lightDecls: string[] = [];
  const darkDecls: string[] = [];

  if (t) {
    const heading = cleanFontName(t.headingFont);
    if (heading && heading !== DEFAULT_SITE_TYPOGRAPHY.headingFont) {
      rootDecls.push(`--font-script: ${quoteFontStack(heading, 'Georgia, serif')};`);
    }
    const body = cleanFontName(t.bodyFont);
    if (body && body !== DEFAULT_SITE_TYPOGRAPHY.bodyFont) {
      rootDecls.push(`--font-serif: ${quoteFontStack(body, 'Georgia, serif')};`);
    }
    const ui = cleanFontName(t.uiFont);
    if (ui && ui !== DEFAULT_SITE_TYPOGRAPHY.uiFont) {
      rootDecls.push(`--font-sans: ${quoteFontStack(ui, 'system-ui, sans-serif')};`);
    }
  }

  if (c) {
    const navy = cleanCssVal(c.navy);
    if (navy && navy.toLowerCase() !== DEFAULT_SITE_COLORS.navy.toLowerCase()) {
      rootDecls.push(`--color-navy: ${navy};`);
      rootDecls.push(`--color-night: ${navy};`);
      lightDecls.push(`--heading: ${navy};`);
      lightDecls.push(`--btn-bg: ${navy};`);
    }
    const rose = cleanCssVal(c.rose);
    if (rose && rose.toLowerCase() !== DEFAULT_SITE_COLORS.rose.toLowerCase()) {
      rootDecls.push(`--color-rose: ${rose};`);
    }
    const roseDeep = cleanCssVal(c.roseDeep);
    if (roseDeep && roseDeep.toLowerCase() !== DEFAULT_SITE_COLORS.roseDeep.toLowerCase()) {
      rootDecls.push(`--color-rose-deep: ${roseDeep};`);
      rootDecls.push(`--btn-bg-hover: ${roseDeep};`);
      lightDecls.push(`--accent-ink: ${roseDeep};`);
      darkDecls.push(`--btn-bg-hover: ${roseDeep};`);
    }
    const gold = cleanCssVal(c.gold);
    if (gold && gold.toLowerCase() !== DEFAULT_SITE_COLORS.gold.toLowerCase()) {
      rootDecls.push(`--color-gold: ${gold};`);
      lightDecls.push(`--gold-ink: ${gold};`);
    }

    /* Light-mode surface & text overrides */
    const background = cleanCssVal(c.background);
    if (background && background.toLowerCase() !== DEFAULT_SITE_COLORS.background.toLowerCase()) {
      lightDecls.push(`--bg: ${background};`);
      lightDecls.push(`--hero-bg: ${background};`);
    }
    const surface = cleanCssVal(c.surface);
    if (surface && surface.toLowerCase() !== DEFAULT_SITE_COLORS.surface.toLowerCase()) {
      lightDecls.push(`--surface: ${surface};`);
    }
    const text = cleanCssVal(c.text);
    if (text && text.toLowerCase() !== DEFAULT_SITE_COLORS.text.toLowerCase()) {
      lightDecls.push(`--ink: ${text};`);
      lightDecls.push(`--hero-ink: ${text};`);
    }
    const muted = cleanCssVal(c.mutedText);
    if (muted && muted.toLowerCase() !== DEFAULT_SITE_COLORS.mutedText.toLowerCase()) {
      lightDecls.push(`--ink-2: ${muted};`);
      lightDecls.push(`--hero-ink-2: ${muted};`);
    }

    /* Dark-mode surface & text overrides */
    const darkBg = cleanCssVal(c.darkBackground);
    if (darkBg && darkBg.toLowerCase() !== DEFAULT_SITE_COLORS.darkBackground.toLowerCase()) {
      darkDecls.push(`--bg: ${darkBg};`);
      darkDecls.push(`--hero-bg: ${darkBg};`);
    }
    const darkSurface = cleanCssVal(c.darkSurface);
    if (darkSurface && darkSurface.toLowerCase() !== DEFAULT_SITE_COLORS.darkSurface.toLowerCase()) {
      darkDecls.push(`--surface: ${darkSurface};`);
    }
    const darkText = cleanCssVal(c.darkText);
    if (darkText && darkText.toLowerCase() !== DEFAULT_SITE_COLORS.darkText.toLowerCase()) {
      darkDecls.push(`--ink: ${darkText};`);
      darkDecls.push(`--hero-ink: ${darkText};`);
      darkDecls.push(`--heading: ${darkText};`);
    }
    const darkMuted = cleanCssVal(c.darkMutedText);
    if (darkMuted && darkMuted.toLowerCase() !== DEFAULT_SITE_COLORS.darkMutedText.toLowerCase()) {
      darkDecls.push(`--ink-2: ${darkMuted};`);
      darkDecls.push(`--hero-ink-2: ${darkMuted};`);
    }
  }

  const rules: string[] = [];
  if (rootDecls.length > 0) {
    rules.push(`:root {\n  ${rootDecls.join('\n  ')}\n}`);
  }
  if (lightDecls.length > 0) {
    rules.push(
      `[data-theme="light"] {\n  ${lightDecls.join('\n  ')}\n}\n@media (prefers-color-scheme: light) {\n  :root:not([data-theme="dark"]) {\n    ${lightDecls.join('\n    ')}\n  }\n}`
    );
  }
  if (darkDecls.length > 0) {
    rules.push(
      `[data-theme="dark"] {\n  ${darkDecls.join('\n  ')}\n}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n    ${darkDecls.join('\n    ')}\n  }\n}`
    );
  }

  const basePx = t?.baseFontSizePx;
  if (
    typeof basePx === 'number' &&
    Number.isFinite(basePx) &&
    basePx !== DEFAULT_SITE_TYPOGRAPHY.baseFontSizePx
  ) {
    const clamped = Math.min(20, Math.max(14, Math.round(basePx)));
    rules.push(`html { font-size: ${clamped}px; }`);
  }

  return rules.join('\n');
}
