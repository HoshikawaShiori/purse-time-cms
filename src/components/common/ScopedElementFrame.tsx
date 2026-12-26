import React, { useMemo } from 'react';
import { useResolvedMediaUrl } from '../../hooks/useResolvedMediaUrl';
import type { ElementThemeOverride } from '../../types/cms';
import { getElementScopeId, scopeElementCss } from '../../utils/scopeElementCss';
import { sanitizeUrl } from '../../utils/url';

interface ScopedElementFrameProps {
  instanceId: string;
  customCss?: string;
  themeOverride?: ElementThemeOverride;
  className?: string;
  children: React.ReactNode;
}

/** Reject dangerous characters inside generated CSS declarations */
function sanitizeCssValue(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/[;{}<>]|expression\s*\(|javascript:/i.test(trimmed)) return '';
  return trimmed;
}

function buildThemeCss(scopeId: string, theme: ElementThemeOverride): string {
  const selector = `[data-cms-element="${scopeId}"]`;
  const rules: string[] = [];
  const vars: string[] = [];

  const bgType = theme.backgroundType ?? 'inherit';
  const hasCustomBg = bgType !== 'inherit';
  const bgColor = sanitizeCssValue(theme.backgroundColor);
  const bgGradient = sanitizeCssValue(theme.backgroundGradient);
  const headingColor = sanitizeCssValue(theme.headingColor);
  const textColor = sanitizeCssValue(theme.textColor);
  const mutedTextColor = sanitizeCssValue(theme.mutedTextColor);
  const accentColor = sanitizeCssValue(theme.accentColor);
  const borderColor = sanitizeCssValue(theme.borderColor);

  if (bgColor && (bgType === 'color' || bgType === 'image' || bgType === 'video')) {
    vars.push(`--pt-bg: ${bgColor};`);
  }
  if (headingColor) vars.push(`--pt-heading: ${headingColor};`);
  if (textColor) vars.push(`--pt-text: ${textColor};`);
  if (mutedTextColor) vars.push(`--pt-muted: ${mutedTextColor};`);
  if (accentColor) vars.push(`--pt-accent: ${accentColor};`);
  if (borderColor) vars.push(`--pt-border: ${borderColor};`);

  if (vars.length > 0) {
    rules.push(`${selector} { ${vars.join(' ')} }`);
  }

  if (hasCustomBg) {
    if (bgType === 'color' && bgColor) {
      rules.push(`${selector} { background-color: ${bgColor}; }`);
    } else if (bgType === 'gradient' && bgGradient) {
      rules.push(`${selector} { background: ${bgGradient}; }`);
    } else if ((bgType === 'image' || bgType === 'video') && bgColor) {
      rules.push(`${selector} { background-color: ${bgColor}; }`);
    }
    /* Make inner section background transparent so wrapper color/gradient/image/video shines through */
    rules.push(
      `${selector} .pt-section, ${selector} .pt-custom, ${selector} .pt-site-footer { background-color: transparent; background-image: none; }`
    );
    /* Hide hero's baked-in scrim/image layer ONLY when replacing with custom media/video */
    if (bgType === 'video' || bgType === 'image') {
      rules.push(`${selector} .pt-hero-scrim { opacity: 0.35; }`);
    }
  }

  if (headingColor) {
    rules.push(
      `${selector} .pt-title, ${selector} .pt-card-title, ${selector} .pt-row-title, ${selector} .pt-footer-heading, ${selector} h1, ${selector} h2, ${selector} h3 { color: ${headingColor}; }`
    );
  }

  if (textColor) {
    rules.push(
      `${selector}, ${selector} .pt-prose, ${selector} .pt-lead, ${selector} .pt-card-desc, ${selector} .pt-row-note, ${selector} .pt-footer-tagline, ${selector} .pt-footer-link, ${selector} .pt-nav-link, ${selector} .pt-nav-menu-btn, ${selector} p { color: ${textColor}; }`
    );
  }

  if (mutedTextColor) {
    rules.push(
      `${selector} .pt-card-meta, ${selector} .pt-card-spec, ${selector} .pt-result-count, ${selector} .pt-carousel-count, ${selector} .pt-meta, ${selector} .pt-footer-bottom, ${selector} dt { color: ${mutedTextColor}; }`
    );
  }

  if (accentColor) {
    rules.push(
      `${selector} .pt-reset-btn, ${selector} .pt-card-link, ${selector} .pt-footer-heading { color: ${accentColor}; }`
    );
    rules.push(
      `${selector} .pt-cta-line { background-color: ${accentColor}; }`
    );
    rules.push(
      `${selector} a.pt-cta, ${selector} button.pt-cta { border-color: ${accentColor}; text-decoration-color: ${accentColor}; }`
    );
  }

  if (borderColor) {
    rules.push(
      `${selector} .pt-section, ${selector} .pt-media, ${selector} .pt-media-frame, ${selector} .pt-card-media, ${selector} .pt-filter-bar, ${selector} .pt-list, ${selector} .pt-list-row, ${selector} .pt-specs, ${selector} .pt-spec-row, ${selector} .pt-gallery-main, ${selector} .pt-footer-bottom, ${selector} .pt-pagination, ${selector} .pt-card { border-color: ${borderColor}; }`
    );
  }

  return rules.join('\n');
}

/**
 * Wraps any CMS element in a deterministic `[data-cms-element="<id>"]` scope,
 * applies optional per-element theme & background overrides (color, gradient, image, or video),
 * and injects its sanitized, element-scoped Custom CSS override (if configured).
 */
export const ScopedElementFrame: React.FC<ScopedElementFrameProps> = ({
  instanceId,
  customCss,
  themeOverride,
  className,
  children,
}) => {
  const scopeId = getElementScopeId(instanceId);
  const scopedCss = useMemo(() => scopeElementCss(customCss, instanceId), [customCss, instanceId]);

  const themeActive = Boolean(themeOverride?.enabled);
  const bgType = themeActive ? (themeOverride?.backgroundType ?? 'inherit') : 'inherit';

  const rawBgImage =
    themeActive && bgType === 'image' ? sanitizeUrl(themeOverride?.backgroundImageUrl, '') : '';
  const rawBgVideo =
    themeActive && bgType === 'video' ? sanitizeUrl(themeOverride?.backgroundVideoUrl, '') : '';
  const rawPoster =
    themeActive && bgType === 'video' ? sanitizeUrl(themeOverride?.backgroundVideoPoster, '') : '';

  const resolvedBgImage = useResolvedMediaUrl(rawBgImage);
  const resolvedBgVideo = useResolvedMediaUrl(rawBgVideo);
  const resolvedPoster = useResolvedMediaUrl(rawPoster);

  const themeCss = useMemo(
    () => (themeActive && themeOverride ? buildThemeCss(scopeId, themeOverride) : ''),
    [themeActive, themeOverride, scopeId]
  );

  const hasMediaLayer =
    (bgType === 'image' && Boolean(resolvedBgImage)) ||
    (bgType === 'video' && Boolean(resolvedBgVideo));
  const overlayOpacity =
    themeActive && (bgType === 'image' || bgType === 'video')
      ? Math.min(1, Math.max(0, Number(themeOverride?.overlayOpacity ?? 0)))
      : 0;
  const overlayColor = sanitizeCssValue(themeOverride?.overlayColor) || '#000000';
  const showOverlay = hasMediaLayer && overlayOpacity > 0;

  const wrapperClasses = [
    'cms-element-scope',
    hasMediaLayer ? 'relative overflow-hidden' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const bgPosition = sanitizeCssValue(themeOverride?.backgroundPosition) || 'center';
  const bgSize = sanitizeCssValue(themeOverride?.backgroundSize) || 'cover';

  return (
    <div data-cms-element={scopeId} className={wrapperClasses}>
      {themeCss && <style data-cms-theme={scopeId}>{themeCss}</style>}
      {scopedCss && <style data-cms-style={scopeId}>{scopedCss}</style>}

      {bgType === 'image' && resolvedBgImage && (
        <img
          src={resolvedBgImage}
          alt=""
          aria-hidden="true"
          className="pt-bg-media pt-bg-image pointer-events-none absolute inset-0 z-0 h-full w-full"
          style={{
            objectFit: bgSize === 'contain' ? 'contain' : 'cover',
            objectPosition: bgPosition,
          }}
        />
      )}

      {bgType === 'video' && resolvedBgVideo && (
        <video
          src={resolvedBgVideo}
          poster={resolvedPoster || undefined}
          autoPlay
          playsInline
          muted={themeOverride?.backgroundVideoMuted ?? true}
          loop={themeOverride?.backgroundVideoLoop ?? true}
          aria-hidden="true"
          className="pt-bg-media pt-bg-video pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
          style={{ objectPosition: bgPosition }}
        />
      )}

      {showOverlay && (
        <div
          aria-hidden="true"
          className="pt-bg-overlay pointer-events-none absolute inset-0 z-[1]"
          style={{ backgroundColor: overlayColor, opacity: overlayOpacity }}
        />
      )}

      {hasMediaLayer ? <div className="relative z-10">{children}</div> : children}
    </div>
  );
};
