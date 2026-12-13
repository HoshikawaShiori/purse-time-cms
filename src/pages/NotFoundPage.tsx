import React from 'react';
import { ArrowRightIcon } from '../components/common/Icons';
import { SmartLink } from '../components/common/SmartLink';
import { SiteLayout } from '../components/layout/SiteLayout';
import { SeoHead } from '../seo/SeoHead';

export const NotFoundPage: React.FC = () => (
  <SiteLayout pageVariant="inner">
    <SeoHead
      seo={{
        title: 'Page Not Found — Purse TIME',
        description: 'The requested showroom page could not be found.',
        robots: 'noindex, nofollow',
      }}
    />
    <section className="py-20 lg:py-32">
      <div className="mx-auto w-full max-w-[1304px] px-5 pt-28 md:px-8">
        <h1 className="font-script text-[clamp(2.5rem,1.7rem+2.2vw,3.5rem)] font-semibold leading-[1.12] text-heading text-balance">
          Page not found
        </h1>
        <p className="mt-4 max-w-[42ch] text-base text-ink-2">
          The page you are looking for is not published or has moved. Explore the showroom or browse
          the full collection below.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <SmartLink
            href="/"
            className="inline-flex min-h-12 items-center justify-center bg-btn px-6 font-bold tracking-[0.02em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
          >
            Return to showroom
          </SmartLink>
          <SmartLink
            href="/gallery"
            className="group inline-flex min-h-11 items-center gap-2.5 font-bold text-heading underline decoration-gold decoration-[1.5px] underline-offset-[6px] transition-colors duration-150 hover:text-accent-ink hover:decoration-current"
          >
            Open full gallery
            <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
          </SmartLink>
        </div>
      </div>
    </section>
  </SiteLayout>
);
