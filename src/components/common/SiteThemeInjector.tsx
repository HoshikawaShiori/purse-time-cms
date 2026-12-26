import React, { useEffect, useMemo } from 'react';
import { useResolvedCustomFonts } from '../../hooks/useResolvedCustomFonts';
import { buildSiteThemeCss, getGoogleFontsUrl } from '../../shared/siteTheme';
import type { SiteSettings } from '../../types/site';

interface SiteThemeInjectorProps {
  settings: SiteSettings | null;
}

/**
 * Injects site-wide typography, uploaded/URL custom `@font-face` rules, custom font
 * stylesheets, and Light/Dark color palette overrides saved in Brand Settings.
 */
export const SiteThemeInjector: React.FC<SiteThemeInjectorProps> = ({ settings }) => {
  const css = useMemo(() => buildSiteThemeCss(settings), [settings]);
  const fontUrl = useMemo(() => getGoogleFontsUrl(settings?.typography), [settings?.typography]);
  const { fontFaceCss, stylesheetUrls } = useResolvedCustomFonts(settings?.typography?.customFonts);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById('pt-site-fonts') as HTMLLinkElement | null;
    if (!fontUrl) {
      existing?.remove();
      return;
    }
    if (existing) {
      if (existing.href !== fontUrl) existing.href = fontUrl;
      return;
    }
    const link = document.createElement('link');
    link.id = 'pt-site-fonts';
    link.rel = 'stylesheet';
    link.href = fontUrl;
    document.head.appendChild(link);
  }, [fontUrl]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const attr = 'data-pt-custom-font-css';
    const existing = Array.from(document.head.querySelectorAll<HTMLLinkElement>(`link[${attr}]`));
    const needed = new Set(stylesheetUrls);

    existing.forEach((el) => {
      if (!needed.has(el.getAttribute('href') ?? '')) {
        el.remove();
      }
    });

    const presentHrefs = new Set(
      Array.from(document.head.querySelectorAll<HTMLLinkElement>(`link[${attr}]`)).map(
        (el) => el.getAttribute('href') ?? ''
      )
    );

    stylesheetUrls.forEach((url) => {
      if (presentHrefs.has(url)) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.setAttribute(attr, 'true');
      document.head.appendChild(link);
    });
  }, [stylesheetUrls]);

  return (
    <>
      {fontFaceCss && <style id="pt-site-custom-fonts">{fontFaceCss}</style>}
      {css && <style id="pt-site-theme">{css}</style>}
    </>
  );
};
