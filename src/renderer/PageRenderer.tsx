import React, { useEffect, useRef, useState } from 'react';
import { ScopedElementFrame } from '../components/common/ScopedElementFrame';
import { SectionWithHtmlOverride } from '../components/common/SectionWithHtmlOverride';
import { UnknownElementFallback } from '../components/common/StateFeedback';
import { isRegisteredComponentKey } from '../registry/sectionRegistry';
import type { ElementThemeOverride, PageElementInstance } from '../types/cms';

/**
 * Lazy scroll-reveal wrapper for below-the-fold CMS sections.
 * Renders fully visible during SSR and under reduced-motion; smoothly reveals on scroll in browser.
 */
const SectionReveal: React.FC<{ immediate: boolean; children: React.ReactNode }> = ({
  immediate,
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (immediate) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96) return;

    setHidden(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setHidden(false);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.04 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  if (immediate) {
    return <>{children}</>;
  }

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-400 ease-showroom ${
        hidden ? 'translate-y-3 opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      {children}
    </div>
  );
};

interface SectionBoundaryProps {
  instanceId: string;
  componentKey: string;
  children: React.ReactNode;
}

interface SectionBoundaryState {
  hasError: boolean;
}

/** Isolates malformed CMS element configurations so one bad instance never breaks a page. */
class SectionErrorBoundary extends React.Component<SectionBoundaryProps, SectionBoundaryState> {
  state: SectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error(
        `[PageRenderer] Section "${this.props.componentKey}" (${this.props.instanceId}) failed:`,
        error
      );
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

interface PageRendererProps {
  elements: PageElementInstance[];
  /** Optional editor-only props to enable click-to-select directly on the live preview canvas. */
  selectedElementId?: string | null;
  onSelectElement?: (id: string) => void;
  elementLabels?: Record<string, string>;
  /** Skips scroll-reveal observer (recommended inside preview iframes). */
  disableReveal?: boolean;
}

/**
 * Dynamic CMS page renderer:
 * - Filters enabled instances (`isEnabled !== false`)
 * - Sorts deterministically by `position`
 * - Supports multiple independent instances of the same `componentKey`
 * - Handles unknown keys and invalid configs safely
 * - When `onSelectElement` is supplied (Admin Page Editor only), wraps each section
 *   with an unobtrusive click-to-select ring and section label pill.
 */
export const PageRenderer: React.FC<PageRendererProps> = ({
  elements,
  selectedElementId,
  onSelectElement,
  elementLabels,
  disableReveal = false,
}) => {
  const ordered = [...elements]
    .filter((el) => el.isEnabled)
    .sort((a, b) => a.position - b.position);

  if (ordered.length === 0) {
    return (
      <section className="py-20 lg:py-32">
        <div className="mx-auto w-full max-w-[1304px] px-5 md:px-8">
          <p className="mt-4 max-w-[42ch] text-base text-ink-2">
            This page has no published sections yet.
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      {ordered.map((instance, idx) => {
        if (!isRegisteredComponentKey(instance.componentKey)) {
          return (
            <UnknownElementFallback
              key={instance.id}
              componentKey={instance.componentKey}
              instanceId={instance.id}
            />
          );
        }

        const safeContent =
          instance.content && typeof instance.content === 'object' ? instance.content : {};
        const safeSettings =
          instance.settings && typeof instance.settings === 'object' ? instance.settings : {};
        const customCss =
          typeof safeSettings.customCss === 'string' ? safeSettings.customCss : undefined;
        const themeOverride =
          safeSettings.themeOverride && typeof safeSettings.themeOverride === 'object'
            ? (safeSettings.themeOverride as ElementThemeOverride)
            : undefined;

        const rendered = (
          <ScopedElementFrame
            instanceId={instance.id}
            customCss={customCss}
            themeOverride={themeOverride}
          >
            <SectionWithHtmlOverride
              componentKey={instance.componentKey}
              instanceId={instance.id}
              content={safeContent}
              settings={safeSettings}
            />
          </ScopedElementFrame>
        );

        if (onSelectElement) {
          const isSelected = selectedElementId === instance.id;
          const label = elementLabels?.[instance.id] ?? instance.componentKey;
          return (
            <SectionErrorBoundary
              key={instance.id}
              instanceId={instance.id}
              componentKey={instance.componentKey}
            >
              <div
                role="button"
                tabIndex={0}
                aria-label={`Edit ${label} section`}
                onClick={(e) => {
                  const target = e.target as HTMLElement | null;
                  if (target?.closest('a')) {
                    e.preventDefault();
                  }
                  onSelectElement(instance.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectElement(instance.id);
                  }
                }}
                className={`group/canvas relative cursor-pointer transition-shadow ${
                  isSelected
                    ? 'z-10 outline-2 -outline-offset-2 outline-[#B53555]'
                    : 'hover:outline-2 hover:-outline-offset-2 hover:outline-[#B47C2E]/70'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-2 left-2 z-20 px-2.5 py-1 font-sans text-[11px] font-medium shadow-sm transition-opacity ${
                    isSelected
                      ? 'bg-[#B53555] text-white opacity-100'
                      : 'bg-[#122A55]/90 text-white opacity-0 group-hover/canvas:opacity-100'
                  }`}
                >
                  {label} {isSelected ? '· Editing' : '· Click to edit'}
                </span>
                <div className="pointer-events-none">{rendered}</div>
              </div>
            </SectionErrorBoundary>
          );
        }

        return (
          <SectionErrorBoundary
            key={instance.id}
            instanceId={instance.id}
            componentKey={instance.componentKey}
          >
            <SectionReveal immediate={disableReveal || idx === 0}>{rendered}</SectionReveal>
          </SectionErrorBoundary>
        );
      })}
    </>
  );
};
