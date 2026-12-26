import React from 'react';
import type { PrinciplesGridContent, PrinciplesGridSettings } from '../../../types/cms';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { RichProse } from '../../common/RichProse';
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
      className="pt-principles pt-section border-t border-hairline bg-subtle py-20 md:py-24 lg:py-32"
    >
      <div className="pt-container mx-auto w-full max-w-[1304px] px-6 md:px-8">
        <h2
          id={headingId}
          className="pt-title font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance"
        >
          <BrandHeadingText text={content.title} />
        </h2>
        <div className={`pt-grid mt-12 grid grid-cols-1 gap-8 lg:gap-12 ${columns}`}>
          {(content.items ?? []).map((item) => (
            <article key={item.title} className="pt-card border-t border-gold/60 pt-6">
              <h3 className="pt-card-title mb-3 font-serif text-lg font-medium text-heading">{item.title}</h3>
              <RichProse value={item.body} className="pt-prose max-w-[36ch] text-[0.9375rem] text-ink-2" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
