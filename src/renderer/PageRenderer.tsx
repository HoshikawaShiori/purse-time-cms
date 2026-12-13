import React from 'react';
import { UnknownElementFallback } from '../components/common/StateFeedback';
import { resolveSectionComponent } from '../registry/sectionRegistry';
import type { PageElementInstance } from '../types/cms';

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
      {ordered.map((instance) => {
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
            <Component
              instanceId={instance.id}
              content={safeContent}
              settings={safeSettings}
            />
          </SectionErrorBoundary>
        );
      })}
    </>
  );
};
