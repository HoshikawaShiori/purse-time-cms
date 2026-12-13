import React from 'react';
import { SmartLink } from './SmartLink';

export const PageLoadingState: React.FC = () => (
  <section className="py-20 lg:py-32" aria-busy="true" aria-live="polite">
    <div className="mx-auto w-full max-w-[1304px] px-5 pt-28 md:px-8">
      <p className="mt-4 max-w-[42ch] text-base text-ink-2">Loading showroom page…</p>
    </div>
  </section>
);

export const PageErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <section className="py-20 lg:py-32" role="alert">
    <div className="mx-auto w-full max-w-[1304px] px-5 pt-28 md:px-8">
      <h1 className="font-script text-[clamp(2.5rem,1.7rem+2.2vw,3.5rem)] font-semibold leading-[1.12] text-heading text-balance">
        Unable to load page
      </h1>
      <p className="mt-4 max-w-[42ch] text-base text-ink-2">{message}</p>
      <div className="mt-7 flex flex-wrap items-center gap-6">
        {onRetry && (
          <button
            type="button"
            className="inline-flex min-h-12 items-center justify-center bg-btn px-6 font-bold tracking-[0.02em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            onClick={onRetry}
          >
            Try again
          </button>
        )}
        <SmartLink
          href="/"
          className="inline-flex min-h-11 items-center gap-2.5 font-bold text-heading underline decoration-gold decoration-[1.5px] underline-offset-[6px] transition-colors duration-150 hover:text-accent-ink hover:decoration-current"
        >
          Return to showroom
        </SmartLink>
      </div>
    </div>
  </section>
);

export const UnknownElementFallback: React.FC<{ componentKey: string; instanceId: string }> = ({
  componentKey,
  instanceId,
}) => {
  if (!import.meta.env.DEV) {
    return null;
  }
  return (
    <section className="py-20" data-unknown-element={componentKey}>
      <div className="mx-auto w-full max-w-[1304px] px-5 md:px-8">
        <div className="border border-hairline bg-subtle px-8 py-16 text-center">
          <h2 className="font-script text-4xl font-semibold text-heading">Unregistered element</h2>
          <p className="mx-auto mt-3 max-w-[42ch] text-ink-2">
            Component key <code>{componentKey}</code> (instance <code>{instanceId}</code>) is not
            registered in <code>sectionRegistry.ts</code>.
          </p>
        </div>
      </div>
    </section>
  );
};
