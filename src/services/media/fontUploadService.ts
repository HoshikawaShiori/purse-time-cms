import { env } from '../../config/env';
import { deleteMediaBlob, isIndexedDbMediaUrl, saveMediaBlob } from '../../shared/mediaBlobStore';
import type { CustomFontAsset, CustomFontFormat } from '../../types/site';
import { httpClient } from '../api/httpClient';

const MAX_FONT_BYTES = 10 * 1024 * 1024; // 10 MB

export function detectFontFormatFromName(nameOrUrl: string): CustomFontFormat | null {
  const clean = nameOrUrl.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.woff2')) return 'woff2';
  if (clean.endsWith('.woff')) return 'woff';
  if (clean.endsWith('.ttf')) return 'truetype';
  if (clean.endsWith('.otf')) return 'opentype';
  return null;
}

export function deriveFontNameFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, '');
  const cleaned = base
    .replace(/[-_]+/g, ' ')
    .replace(/\b(regular|bold|italic|medium|light|semibold|variable|vf|webfont|\d{3})\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Custom Font';
  return cleaned
    .split(' ')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

export function deriveFontNameFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, 'https://example.com');
    const fam = parsed.searchParams.get('family');
    if (fam) {
      const first = fam.split(':')[0].replace(/\+/g, ' ').trim();
      if (first) return first;
    }
    const lastSeg = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    if (lastSeg && !lastSeg.toLowerCase().endsWith('.css')) {
      return deriveFontNameFromFileName(decodeURIComponent(lastSeg));
    }
  } catch {
    /* ignore malformed url */
  }
  return '';
}

function sanitizeFontName(name: string): string {
  return name.trim().replace(/['";{}<>\\]/g, '').slice(0, 80);
}

export function isValidFontUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^data:font\//i.test(trimmed)) return true;
  if (/^data:application\/(font-woff2?|x-font-ttf|x-font-opentype|vnd\.ms-fontobject)/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getFontFormatLabel(format?: CustomFontFormat): string {
  switch (format) {
    case 'woff2':
      return 'WOFF2';
    case 'woff':
      return 'WOFF';
    case 'truetype':
      return 'TTF';
    case 'opentype':
      return 'OTF';
    case 'stylesheet':
      return 'Stylesheet';
    default:
      return 'Font';
  }
}

/**
 * Uploads a local font file (.woff2, .woff, .ttf, .otf).
 * - In mock-production mode: stores binary Blob in IndexedDB (`idb://media/font-...`).
 * - In live API mode: uploads multipart `FormData` to `POST /media/upload` with `kind: 'font'`.
 */
export async function uploadFontFile(
  file: File,
  customName?: string
): Promise<CustomFontAsset> {
  const format = detectFontFormatFromName(file.name);
  if (!format) {
    throw new Error(
      `Unsupported font file "${file.name}". Please upload a .woff2, .woff, .ttf, or .otf file.`
    );
  }
  if (file.size > MAX_FONT_BYTES) {
    throw new Error(`Font file "${file.name}" exceeds the 10 MB limit.`);
  }

  const name = sanitizeFontName(customName || '') || deriveFontNameFromFileName(file.name);
  const id = `font-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  if (!env.apiStaticJson) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('kind', 'font');
    formData.append('name', name);
    const { data } = await httpClient.post<{ url: string }>('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      id,
      name,
      sourceType: 'url',
      url: data.url,
      format,
      fileName: file.name,
      sizeBytes: file.size,
    };
  }

  const idbUrl = await saveMediaBlob(id, file);
  return {
    id,
    name,
    sourceType: 'upload',
    url: idbUrl,
    format,
    fileName: file.name,
    sizeBytes: file.size,
  };
}

/**
 * Registers a custom font from an external or relative URL.
 * Supports both direct font files (.woff2, .woff, .ttf, .otf) and font CSS stylesheets
 * (e.g. Google Fonts, Fontshare, Adobe Fonts / Typekit, or self-hosted .css).
 */
export function createFontFromUrl(rawUrl: string, customName?: string): CustomFontAsset {
  const trimmedUrl = rawUrl.trim();
  if (!isValidFontUrl(trimmedUrl)) {
    throw new Error(
      'Enter a valid font URL starting with https://, http://, /, or data:font/.'
    );
  }

  const directFormat = detectFontFormatFromName(trimmedUrl);
  const format: CustomFontFormat = directFormat ?? 'stylesheet';
  const name = sanitizeFontName(customName || '') || deriveFontNameFromUrl(trimmedUrl);

  if (!name) {
    throw new Error('Please enter a font family name (for example, "Cormorant Infant").');
  }

  const id = `font-url-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name,
    sourceType: 'url',
    url: trimmedUrl,
    format,
  };
}

export async function removeUploadedFontBlob(asset: CustomFontAsset): Promise<void> {
  if (isIndexedDbMediaUrl(asset.url)) {
    await deleteMediaBlob(asset.url);
  }
}

export const fontUploadService = {
  maxBytes: MAX_FONT_BYTES,
  uploadFontFile,
  createFontFromUrl,
  removeUploadedFontBlob,
};
