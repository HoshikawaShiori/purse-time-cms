import React, { useEffect, useRef, useState } from 'react';
import { UnknownElementFallback } from '../components/common/StateFeedback';
import { resolveSectionComponent } from '../registry/sectionRegistry';
import type { PageElementInstance } from '../types/cms';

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
}

/**
 * Dynamic CMS page renderer:
 * - Filters enabled instances (`isEnabled !== false`)
 * - Sorts deterministically by `position`
 * - Supports multiple independent instances of the same `componentKey`
 * - Handles unknown keys and invalid configs safely
 */
export const PageRenderer: React.FC<PageRendererProps> = ({ elements }) => {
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
        const Component = resolveSectionComponent(instance.componentKey);
        if (!Component) {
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

        return (
          <SectionErrorBoundary
            key={instance.id}
            instanceId={instance.id}
            componentKey={instance.componentKey}
          >
            <SectionReveal immediate={idx === 0}>
              <Component
                instanceId={instance.id}
                content={safeContent}
                settings={safeSettings}
              />
            </SectionReveal>
          </SectionErrorBoundary>
        );
      })}
    </>
  );
};
