import React from 'react';
import type { PrinciplesGridContent, PrinciplesGridSettings } from '../../../types/cms';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

export const PrinciplesGridSection: React.FC<
  SectionComponentProps<PrinciplesGridContent, PrinciplesGridSettings>
> = ({ instanceId, content, settings }) => {
  const headingId = `${instanceId}-title`;
  const columns = settings?.columns === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3';

  return (
    <section
      id={settings?.anchorId}
      aria-labelledby={headingId}
      className="border-t border-hairline bg-subtle py-20 md:py-24 lg:py-32"
    >
      <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <h2
          id={headingId}
          className="font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance"
        >
          <BrandHeadingText text={content.title} />
        </h2>
        <div className={`mt-12 grid grid-cols-1 gap-8 lg:gap-12 ${columns}`}>
          {(content.items ?? []).map((item) => (
            <article key={item.title} className="border-t border-gold/60 pt-6">
              <h3 className="mb-3 font-serif text-lg font-medium text-heading">{item.title}</h3>
              <p className="max-w-[36ch] text-[0.9375rem] text-ink-2">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
