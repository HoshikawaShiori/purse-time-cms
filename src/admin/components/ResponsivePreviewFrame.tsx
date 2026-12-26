import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Monitor, Moon, Smartphone, Sun, Tablet } from 'lucide-react';
import { useResolvedCustomFonts } from '../../hooks/useResolvedCustomFonts';
import { buildSiteThemeCss, getGoogleFontsUrl } from '../../shared/siteTheme';
import type { SiteSettings } from '../../types/site';

import {
  VIEWPORT_SPECS,
  type PreviewThemeMode,
  type PreviewViewport,
  type PreviewZoomMode,
} from './previewViewportSpecs';

export type { PreviewThemeMode, PreviewViewport, PreviewZoomMode };

function syncHeadStyles(sourceDoc: Document, targetDoc: Document): void {
  const targetHead = targetDoc.head;
  if (!targetHead) return;

  const overrideAnchor = targetHead.querySelector('[data-pt-preview-anchor="true"]');
  const shouldSkip = (node: Element) =>
    node.id === 'pt-admin-preview-fonts' ||
    node.id === 'pt-site-fonts' ||
    node.id === 'pt-site-theme' ||
    node.id === 'pt-site-custom-fonts' ||
    node.hasAttribute('data-pt-custom-font-css');

  const sourceLinks = Array.from(
    sourceDoc.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
  ).filter((n) => !shouldSkip(n) && Boolean(n.href));
  const neededHrefs = new Set(sourceLinks.map((n) => n.href));

  // Diff-based link sync: never remove/recreate existing stylesheet links
  const existingMirroredLinks = Array.from(
    targetHead.querySelectorAll<HTMLLinkElement>('link[data-pt-mirror-href]')
  );
  const existingHrefSet = new Set<string>();
  existingMirroredLinks.forEach((el) => {
    const h = el.getAttribute('data-pt-mirror-href') ?? '';
    if (!neededHrefs.has(h)) {
      el.remove();
    } else {
      existingHrefSet.add(h);
    }
  });
  sourceLinks.forEach((node) => {
    if (existingHrefSet.has(node.href)) return;
    const clone = node.cloneNode(true) as HTMLLinkElement;
    clone.setAttribute('data-pt-mirrored', 'true');
    clone.setAttribute('data-pt-mirror-href', node.href);
    if (overrideAnchor) {
      targetHead.insertBefore(clone, overrideAnchor);
    } else {
      targetHead.appendChild(clone);
    }
  });

  // Diff-based style sync: track by stable key and update textContent only when changed
  const sourceStyles = Array.from(sourceDoc.head.querySelectorAll<HTMLStyleElement>('style')).filter(
    (n) => !shouldSkip(n)
  );
  const neededKeys = new Set<string>();
  const existingMirroredStyles = new Map<string, HTMLStyleElement>();
  targetHead.querySelectorAll<HTMLStyleElement>('style[data-pt-mirror-key]').forEach((el) => {
    existingMirroredStyles.set(el.getAttribute('data-pt-mirror-key') ?? '', el);
  });

  sourceStyles.forEach((node, idx) => {
    const key =
      node.id ||
      node.getAttribute('data-vite-dev-id') ||
      node.getAttribute('data-cms-theme') ||
      node.getAttribute('data-cms-style') ||
      `style-${idx}`;
    neededKeys.add(key);
    const existing = existingMirroredStyles.get(key);
    if (existing) {
      if (existing.textContent !== node.textContent) {
        existing.textContent = node.textContent;
      }
      return;
    }
    const clone = node.cloneNode(true) as HTMLStyleElement;
    clone.setAttribute('data-pt-mirrored', 'true');
    clone.setAttribute('data-pt-mirror-key', key);
    if (overrideAnchor) {
      targetHead.insertBefore(clone, overrideAnchor);
    } else {
      targetHead.appendChild(clone);
    }
  });

  existingMirroredStyles.forEach((el, key) => {
    if (!neededKeys.has(key)) el.remove();
  });
}

function upsertHeadStyle(doc: Document, id: string, css: string): void {
  const existing = doc.getElementById(id) as HTMLStyleElement | null;
  if (!css) {
    existing?.remove();
    return;
  }
  if (existing) {
    if (existing.textContent !== css) existing.textContent = css;
    return;
  }
  const style = doc.createElement('style');
  style.id = id;
  style.textContent = css;
  doc.head.appendChild(style);
}

function upsertHeadLink(doc: Document, id: string, href: string | null): void {
  const existing = doc.getElementById(id) as HTMLLinkElement | null;
  if (!href) {
    existing?.remove();
    return;
  }
  if (existing) {
    if (existing.href !== href) existing.href = href;
    return;
  }
  const link = doc.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  doc.head.appendChild(link);
}

export interface ResponsivePreviewFrameProps {
  viewport: PreviewViewport;
  themeMode: 'light' | 'dark';
  zoomMode?: PreviewZoomMode;
  height?: number;
  title?: string;
  /** Live unsaved SiteSettings override (typography, custom fonts, light/dark colors). */
  siteSettingsOverride?: SiteSettings | null;
  /** Prevents <a> links inside the preview from navigating the parent admin router. */
  disableNavigationLinks?: boolean;
  /** Callback with computed scale percentage (e.g. 52 for 52%). */
  onScaleChange?: (percent: number) => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * True isolated same-origin `<iframe>` preview viewport using React Portal.
 * Evaluates Tailwind breakpoints (`sm:`, `md:`, `lg:`), CSS `@media` queries,
 * `vw`/`vh`/`svh`/`dvh`, `clamp()`, and `[data-theme="light"|"dark"]` accurately
 * at the real device width & height.
 */
export const ResponsivePreviewFrame: React.FC<ResponsivePreviewFrameProps> = ({
  viewport,
  themeMode,
  zoomMode = 'fit',
  height,
  title = 'Live responsive preview',
  siteSettingsOverride,
  disableNavigationLinks = true,
  onScaleChange,
  className = '',
  children,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState<number>(0);

  const spec = VIEWPORT_SPECS[viewport];
  const targetWidth = spec.width;
  const targetHeight = height ?? spec.height;

  const baseOrigin =
    typeof window !== 'undefined' && window.location?.origin ? `${window.location.origin}/` : '/';

  const srcDoc = useMemo(
    () =>
      `<!doctype html><html data-theme="${themeMode}" style="color-scheme:${themeMode};"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="${baseOrigin}"><style data-pt-preview-anchor="true">html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);overflow-x:hidden;}</style></head><body><div id="pt-preview-root"></div></body></html>`,
    // Only build initial srcDoc once per origin; theme/styles update live without reloading iframe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [baseOrigin]
  );

  // Resolve siteSettings override (falls back to parent's injected #pt-site-theme when omitted)
  const effectiveCustomFonts = siteSettingsOverride?.typography?.customFonts;
  const { fontFaceCss, stylesheetUrls } = useResolvedCustomFonts(effectiveCustomFonts);
  const overrideThemeCss = useMemo(
    () => (siteSettingsOverride ? buildSiteThemeCss(siteSettingsOverride) : ''),
    [siteSettingsOverride]
  );
  const overrideGoogleUrl = useMemo(
    () => (siteSettingsOverride ? getGoogleFontsUrl(siteSettingsOverride.typography) : null),
    [siteSettingsOverride]
  );

  const onScaleChangeRef = useRef(onScaleChange);
  const lastReportedScaleRef = useRef<number>(-1);
  useEffect(() => {
    onScaleChangeRef.current = onScaleChange;
  }, [onScaleChange]);

  // Observe available container width for crisp, jitter-free Fit scaling
  useEffect(() => {
    if (typeof window === 'undefined' || !outerRef.current) return;
    const el = outerRef.current;
    let rafId = 0;

    const measure = () => {
      const next = Math.max(240, Math.floor(el.clientWidth));
      setAvailableWidth((prev) => (prev === 0 || Math.abs(next - prev) >= 3 ? next : prev));
    };
    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', scheduleMeasure);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', scheduleMeasure);
      };
    }
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const scale = useMemo(() => {
    if (zoomMode === 'actual') return 1;
    if (!availableWidth) return 1;
    const innerMaxW = Math.max(200, availableWidth - 4);
    return Math.min(1, innerMaxW / targetWidth);
  }, [zoomMode, availableWidth, targetWidth]);

  useEffect(() => {
    const pct = Math.round(scale * 100);
    if (pct !== lastReportedScaleRef.current) {
      lastReportedScaleRef.current = pct;
      onScaleChangeRef.current?.(pct);
    }
  }, [scale]);

  // Wire up iframe document head sync + safe link interception
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let observer: MutationObserver | null = null;
    let cleanupClick: (() => void) | null = null;
    let syncRaf = 0;

    const setup = () => {
      const iframeDoc = iframe.contentDocument;
      if (!iframeDoc || !iframeDoc.head) return;

      const root = iframeDoc.getElementById('pt-preview-root');
      if (!root) return;

      iframeDoc.documentElement.setAttribute('data-theme', themeMode);
      iframeDoc.documentElement.style.colorScheme = themeMode;

      syncHeadStyles(document, iframeDoc);
      setMountNode(root);

      const isStyleRelevant = (node: Node | null) => {
        if (!node) return false;
        const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
        if (!el) return false;
        if (el.tagName === 'STYLE') return true;
        if (el.tagName === 'LINK' && el.getAttribute('rel') === 'stylesheet') return true;
        return false;
      };

      observer = new MutationObserver((mutations) => {
        const relevant = mutations.some((m) => {
          if (m.type === 'characterData') return isStyleRelevant(m.target);
          return (
            Array.from(m.addedNodes).some(isStyleRelevant) ||
            Array.from(m.removedNodes).some(isStyleRelevant)
          );
        });
        if (!relevant) return;
        if (syncRaf) cancelAnimationFrame(syncRaf);
        syncRaf = requestAnimationFrame(() => syncHeadStyles(document, iframeDoc));
      });
      observer.observe(document.head, { childList: true, subtree: true, characterData: true });

      if (disableNavigationLinks) {
        const onClickCapture = (e: MouseEvent) => {
          const target = e.target as HTMLElement | null;
          const anchor = target?.closest('a[href]');
          if (anchor) {
            e.preventDefault();
          }
        };
        iframeDoc.addEventListener('click', onClickCapture, true);
        cleanupClick = () => iframeDoc.removeEventListener('click', onClickCapture, true);
      }
    };

    if (iframe.contentDocument?.readyState === 'complete' && iframe.contentDocument.getElementById('pt-preview-root')) {
      setup();
    } else {
      iframe.addEventListener('load', setup);
    }

    return () => {
      if (syncRaf) cancelAnimationFrame(syncRaf);
      iframe.removeEventListener('load', setup);
      observer?.disconnect();
      cleanupClick?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disableNavigationLinks, srcDoc]);

  // Live update light/dark theme attribute inside iframe without reload
  useEffect(() => {
    const iframeDoc = iframeRef.current?.contentDocument;
    if (!iframeDoc) return;
    iframeDoc.documentElement.setAttribute('data-theme', themeMode);
    iframeDoc.documentElement.style.colorScheme = themeMode;
  }, [themeMode]);

  // Live inject SiteSettings overrides (or mirror saved parent #pt-site-theme) inside iframe
  useEffect(() => {
    const iframeDoc = iframeRef.current?.contentDocument;
    if (!iframeDoc || !iframeDoc.head) return;

    if (siteSettingsOverride) {
      upsertHeadLink(iframeDoc, 'pt-preview-gfonts', overrideGoogleUrl);
      upsertHeadStyle(iframeDoc, 'pt-preview-custom-fonts', fontFaceCss);
      upsertHeadStyle(iframeDoc, 'pt-preview-theme', overrideThemeCss);

      const attr = 'data-pt-preview-font-css';
      const existingLinks = Array.from(
        iframeDoc.head.querySelectorAll<HTMLLinkElement>(`link[${attr}]`)
      );
      const needed = new Set(stylesheetUrls);
      existingLinks.forEach((el) => {
        if (!needed.has(el.getAttribute('href') ?? '')) el.remove();
      });
      const existingHrefs = new Set(
        Array.from(iframeDoc.head.querySelectorAll<HTMLLinkElement>(`link[${attr}]`)).map(
          (el) => el.getAttribute('href') ?? ''
        )
      );
      stylesheetUrls.forEach((url) => {
        if (existingHrefs.has(url)) return;
        const link = iframeDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = url;
        link.setAttribute(attr, 'true');
        iframeDoc.head.appendChild(link);
      });
    } else {
      // Mirror active parent site-theme & custom fonts cleanly
      upsertHeadLink(
        iframeDoc,
        'pt-preview-gfonts',
        (document.getElementById('pt-site-fonts') as HTMLLinkElement | null)?.href ?? null
      );
      upsertHeadStyle(
        iframeDoc,
        'pt-preview-custom-fonts',
        document.getElementById('pt-site-custom-fonts')?.textContent ?? ''
      );
      upsertHeadStyle(
        iframeDoc,
        'pt-preview-theme',
        document.getElementById('pt-site-theme')?.textContent ?? ''
      );

      const attr = 'data-pt-preview-font-css';
      iframeDoc.head.querySelectorAll(`link[${attr}]`).forEach((n) => n.remove());
      document.head.querySelectorAll<HTMLLinkElement>('link[data-pt-custom-font-css]').forEach((src) => {
        const link = iframeDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = src.href;
        link.setAttribute(attr, 'true');
        iframeDoc.head.appendChild(link);
      });
    }
  }, [
    siteSettingsOverride,
    overrideGoogleUrl,
    overrideThemeCss,
    fontFaceCss,
    stylesheetUrls,
    mountNode,
  ]);

  const scaledW = Math.floor(targetWidth * scale);
  const scaledH = Math.floor(targetHeight * scale);

  return (
    <div
      ref={outerRef}
      className={`w-full min-w-0 ${
        zoomMode === 'actual' ? 'overflow-x-auto' : 'overflow-hidden'
      } ${className}`}
    >
      <div
        className="relative mx-auto overflow-hidden border border-hairline bg-bg shadow-sm"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        <iframe
          ref={iframeRef}
          title={`${title} (${spec.label} ${targetWidth}px, ${themeMode})`}
          srcDoc={srcDoc}
          style={{
            width: `${targetWidth}px`,
            height: `${targetHeight}px`,
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
            border: 0,
            display: 'block',
          }}
        />
        {mountNode && createPortal(children, mountNode)}
      </div>
    </div>
  );
};

/** Renders Light, Dark, or Both side-by-side/stacked isolated responsive previews */
export const DualThemePreviewStage: React.FC<{
  viewport: PreviewViewport;
  themeMode: PreviewThemeMode;
  zoomMode?: PreviewZoomMode;
  height?: number;
  title?: string;
  siteSettingsOverride?: SiteSettings | null;
  disableNavigationLinks?: boolean;
  onScaleChange?: (percent: number) => void;
  children: React.ReactNode;
}> = ({
  viewport,
  themeMode,
  zoomMode = 'fit',
  height,
  title = 'Live preview',
  siteSettingsOverride,
  disableNavigationLinks = true,
  onScaleChange,
  children,
}) => {
  if (themeMode !== 'both') {
    return (
      <ResponsivePreviewFrame
        viewport={viewport}
        themeMode={themeMode}
        zoomMode={zoomMode}
        height={height}
        title={title}
        siteSettingsOverride={siteSettingsOverride}
        disableNavigationLinks={disableNavigationLinks}
        onScaleChange={onScaleChange}
      >
        {children}
      </ResponsivePreviewFrame>
    );
  }

  const sideBySide = viewport === 'mobile';
  return (
    <div className={`grid min-w-0 gap-4 ${sideBySide ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
      {(['light', 'dark'] as const).map((mode) => (
        <div key={mode} className="grid min-w-0 gap-1.5">
          <div className="flex items-center justify-between px-0.5 text-[11px] font-medium text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              {mode === 'light' ? (
                <Sun className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
              )}
              {mode === 'light' ? 'Light Mode' : 'Dark Mode'}
            </span>
            <span className="font-mono text-[10px] text-ink-3">
              {VIEWPORT_SPECS[viewport].width} × {height ?? VIEWPORT_SPECS[viewport].height}px
            </span>
          </div>
          <ResponsivePreviewFrame
            viewport={viewport}
            themeMode={mode}
            zoomMode={zoomMode}
            height={height}
            title={`${title} (${mode})`}
            siteSettingsOverride={siteSettingsOverride}
            disableNavigationLinks={disableNavigationLinks}
            onScaleChange={mode === 'light' ? onScaleChange : undefined}
          >
            {children}
          </ResponsivePreviewFrame>
        </div>
      ))}
    </div>
  );
};

export const PreviewViewportToggle: React.FC<{
  value: PreviewViewport;
  onChange: (next: PreviewViewport) => void;
  showLabels?: boolean;
  compact?: boolean;
}> = ({ value, onChange, showLabels = false, compact = false }) => {
  const items: Array<{ key: PreviewViewport; icon: React.FC<{ className?: string }>; label: string }> = [
    { key: 'desktop', icon: Monitor, label: 'Desktop' },
    { key: 'tablet', icon: Tablet, label: 'Tablet' },
    { key: 'mobile', icon: Smartphone, label: 'Mobile' },
  ];
  return (
    <div
      role="group"
      aria-label="Preview viewport"
      className="inline-flex items-center border border-hairline bg-subtle p-0.5"
    >
      {items.map(({ key, icon: Icon, label }) => (
        <button
          key={key}
          type="button"
          title={`${label} (${VIEWPORT_SPECS[key].width}×${VIEWPORT_SPECS[key].height})`}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`inline-flex cursor-pointer items-center gap-1 text-xs transition-colors ${
            compact ? 'h-6 px-2 text-[11px]' : 'h-7 px-2.5'
          } ${
            value === key ? 'bg-surface font-medium text-heading' : 'text-ink-3 hover:text-ink'
          }`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {showLabels && <span>{label}</span>}
        </button>
      ))}
    </div>
  );
};

export const PreviewThemeToggle: React.FC<{
  value: PreviewThemeMode;
  onChange: (next: PreviewThemeMode) => void;
  compact?: boolean;
}> = ({ value, onChange, compact = false }) => (
  <div
    role="group"
    aria-label="Preview theme mode"
    className="inline-flex items-center border border-hairline bg-subtle p-0.5"
  >
    {(
      [
        ['light', Sun, 'Light'],
        ['dark', Moon, 'Dark'],
        ['both', null, 'Both'],
      ] as const
    ).map(([key, Icon, label]) => (
      <button
        key={key}
        type="button"
        title={`Preview ${label} mode`}
        aria-pressed={value === key}
        onClick={() => onChange(key)}
        className={`inline-flex cursor-pointer items-center gap-1 transition-colors ${
          compact ? 'h-6 px-2 text-[11px]' : 'h-7 px-2.5 text-xs'
        } ${
          value === key ? 'bg-surface font-medium text-heading' : 'text-ink-3 hover:text-ink'
        }`}
      >
        {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>{label}</span>
      </button>
    ))}
  </div>
);
