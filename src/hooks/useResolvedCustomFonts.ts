import { useEffect, useMemo, useState } from 'react';
import { getMediaBlobUrl, isIndexedDbMediaUrl } from '../shared/mediaBlobStore';
import { buildCustomFontFaceCss, getCustomFontStylesheetUrls } from '../shared/siteTheme';
import type { CustomFontAsset } from '../types/site';

/**
 * Resolves uploaded (`idb://media/...`) and direct-URL custom fonts into ready-to-inject
 * `@font-face` CSS rules and external stylesheet URLs. SSR-safe.
 */
export function useResolvedCustomFonts(customFonts?: CustomFontAsset[]): {
  fontFaceCss: string;
  stylesheetUrls: string[];
  resolvedUrlMap: Record<string, string>;
} {
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});

  const signature = useMemo(
    () => (customFonts ?? []).map((f) => `${f.id}:${f.url}:${f.format ?? ''}`).join('|'),
    [customFonts]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !customFonts || customFonts.length === 0) {
      setBlobUrls({});
      return;
    }

    let cancelled = false;
    const directEntries: Array<[string, string]> = [];
    const asyncFonts: CustomFontAsset[] = [];

    for (const font of customFonts) {
      if (font.format === 'stylesheet') continue;
      if (isIndexedDbMediaUrl(font.url)) {
        asyncFonts.push(font);
      } else {
        directEntries.push([font.id, font.url]);
      }
    }

    if (asyncFonts.length === 0) {
      setBlobUrls(Object.fromEntries(directEntries));
      return;
    }

    void Promise.all(
      asyncFonts.map(async (font) => {
        const resolved = await getMediaBlobUrl(font.url);
        return [font.id, resolved ?? ''] as [string, string];
      })
    ).then((resolvedEntries) => {
      if (cancelled) return;
      setBlobUrls(Object.fromEntries([...directEntries, ...resolvedEntries]));
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const stylesheetUrls = useMemo(() => getCustomFontStylesheetUrls(customFonts), [customFonts]);
  const fontFaceCss = useMemo(
    () => buildCustomFontFaceCss(customFonts, blobUrls),
    [customFonts, blobUrls]
  );

  return { fontFaceCss, stylesheetUrls, resolvedUrlMap: blobUrls };
}
