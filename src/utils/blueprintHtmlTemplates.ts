export interface BlueprintToken {
  label: string;
  token: string;
}

const TOKENS_BY_BLUEPRINT: Record<string, BlueprintToken[]> = {
  hero: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Intro copy', token: '{{body}}' },
    { label: 'Hero Image', token: '{{image}}' },
    { label: 'CTA Label', token: '{{ctaLabel}}' },
    { label: 'CTA Link', token: '{{ctaHref}}' },
  ],
  centered_about: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Body copy', token: '{{body}}' },
    { label: 'Image', token: '{{image}}' },
    { label: 'CTA Label', token: '{{ctaLabel}}' },
    { label: 'CTA Link', token: '{{ctaHref}}' },
  ],
  collection_nav: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Lead copy', token: '{{lead}}' },
    { label: 'CTA Label', token: '{{ctaLabel}}' },
    { label: 'CTA Link', token: '{{ctaHref}}' },
  ],
  featured_carousel: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Loop Bags', token: '{{#each items}}\n  <!-- bag card -->\n{{/each}}' },
    { label: 'Bag Title', token: '{{title}}' },
    { label: 'Brand', token: '{{maison}}' },
    { label: 'Image', token: '{{image}}' },
    { label: 'Spec', token: '{{spec}}' },
    { label: 'Detail Link', token: '{{url}}' },
    { label: 'Inquire Trigger', token: 'data-cms-inquire="{{id}}"' },
  ],
  editorial_split: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Paragraphs', token: '{{paragraphs}}' },
    { label: 'Image', token: '{{image}}' },
    { label: 'Image Alt', token: '{{imageAlt}}' },
    { label: 'CTA Label', token: '{{ctaLabel}}' },
    { label: 'CTA Link', token: '{{ctaHref}}' },
  ],
  contact_band: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Invitation copy', token: '{{body}}' },
    { label: 'Button Label', token: '{{ctaLabel}}' },
    { label: 'Open Inquiry Modal', token: 'data-cms-inquire="general"' },
  ],
  about_hero: [
    { label: 'Page H1', token: '{{title}}' },
    { label: 'Lead', token: '{{lead}}' },
    { label: 'Supporting Copy', token: '{{subcopy}}' },
    { label: 'Image', token: '{{image}}' },
  ],
  principles_grid: [
    { label: 'Heading', token: '{{title}}' },
  ],
  houses_index: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'CTA Label', token: '{{ctaLabel}}' },
    { label: 'CTA Link', token: '{{ctaHref}}' },
  ],
  catalog_gallery: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Lead Copy', token: '{{lead}}' },
    { label: 'Total Count', token: '{{totalCount}}' },
    { label: 'Loop Bags', token: '{{#each items}}\n  <!-- bag card -->\n{{/each}}' },
    { label: 'Image', token: '{{image}}' },
    { label: 'Detail Link', token: '{{url}}' },
    { label: 'Inquire Trigger', token: 'data-cms-inquire="{{id}}"' },
  ],
  product_detail: [
    { label: 'Title', token: '{{title}}' },
    { label: 'Full Name', token: '{{fullName}}' },
    { label: 'Brand', token: '{{maison}}' },
    { label: 'Image', token: '{{image}}' },
    { label: 'Year', token: '{{year}}' },
    { label: 'Condition', token: '{{condition}}' },
    { label: 'Spec', token: '{{spec}}' },
    { label: 'Description', token: '{{firstDescription}}' },
    { label: 'Loop Photos', token: '{{#each gallery}}\n  <img src="{{src}}" alt="{{alt}}" />\n{{/each}}' },
  ],
  custom_form: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Intro copy', token: '{{intro}}' },
    { label: 'Button Label', token: '{{submitLabel}}' },
    { label: 'Success Note', token: '{{successMessage}}' },
    { label: 'Form Hook', token: 'data-cms-form="custom"' },
  ],
  spotlight_piece: [
    { label: 'Bag Title', token: '{{title}}' },
    { label: 'Brand', token: '{{maison}}' },
    { label: 'Year', token: '{{year}}' },
    { label: 'Image', token: '{{image}}' },
    { label: 'Spec', token: '{{spec}}' },
    { label: 'Condition', token: '{{condition}}' },
    { label: 'Detail Link', token: '{{url}}' },
    { label: 'Inquire Trigger', token: 'data-cms-inquire="{{id}}"' },
  ],
  new_arrivals_grid: [
    { label: 'Heading', token: '{{title}}' },
    { label: 'Lead copy', token: '{{lead}}' },
    { label: 'Total Count', token: '{{totalCount}}' },
    { label: 'Loop Bags', token: '{{#each items}}\n  <!-- bag card -->\n{{/each}}' },
    { label: 'Inquire Trigger', token: 'data-cms-inquire="{{id}}"' },
  ],
};

export function getBlueprintTokens(componentKey: string): BlueprintToken[] {
  return (
    TOKENS_BY_BLUEPRINT[componentKey] ?? [
      { label: 'Heading', token: '{{title}}' },
      { label: 'Body copy', token: '{{body}}' },
      { label: 'Image', token: '{{image}}' },
      { label: 'CTA Label', token: '{{ctaLabel}}' },
      { label: 'CTA Link', token: '{{ctaHref}}' },
      { label: 'Inquire Trigger', token: 'data-cms-inquire="general"' },
    ]
  );
}

/**
 * Generates clean, editable `.pt-*`-classed starter HTML for any registered blueprint,
 * pre-wired to that blueprint's live content fields (`{{title}}`, `{{body}}`, etc.)
 * and catalog loops (`{{#each items}}`) where applicable.
 */
export function generateBlueprintStarterHtml(
  componentKey: string,
  content?: Record<string, unknown>,
  settings?: Record<string, unknown>
): string {
  switch (componentKey) {
    case 'hero':
      return `<section class="pt-hero pt-section" style="position:relative;min-height:86svh;display:flex;align-items:center;background:var(--hero-bg);color:var(--hero-ink);overflow:hidden;">
  <div class="pt-hero-media" style="position:absolute;inset:0;left:36%;">
    <img class="pt-media-img" src="{{image}}" alt="{{imageAlt}}" style="width:100%;height:100%;object-fit:cover;" />
  </div>
  <div class="pt-container" style="position:relative;z-index:10;width:100%;max-width:1304px;margin:0 auto;padding:6rem 2rem;">
    <div class="pt-hero-content" style="max-width:34rem;">
      <h1 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(3rem,5vw,5.5rem);line-height:1.04;color:var(--heading);">{{title}}</h1>
      <div class="pt-prose rich-prose" style="margin-top:1.5rem;font-size:1.1rem;color:var(--hero-ink-2);">{{body}}</div>
      <div style="margin-top:2rem;display:flex;gap:1.5rem;align-items:center;flex-wrap:wrap;">
        <a href="{{ctaHref}}" class="pt-cta" style="background:var(--btn-bg);color:var(--btn-ink);padding:0.85rem 1.75rem;font-family:var(--font-sans),sans-serif;font-size:0.875rem;text-decoration:none;">{{ctaLabel}}</a>
      </div>
    </div>
  </div>
</section>`;

    case 'centered_about':
      return `<section class="pt-about pt-section" style="padding:6rem 1.5rem;background:var(--bg);border-top:1px solid var(--hairline);">
  <div class="pt-container" style="max-width:1280px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:3rem;align-items:center;">
    <h2 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(2.5rem,3.6vw,3.75rem);color:var(--heading);line-height:1.08;">{{title}}</h2>
    <figure class="pt-media" style="border:1px solid var(--hairline);background:var(--surface);padding:0.5rem;">
      <img class="pt-media-img" src="{{image}}" alt="{{imageAlt}}" style="width:100%;aspect-ratio:4/5;object-fit:cover;display:block;" />
    </figure>
    <div class="pt-content">
      <div class="pt-prose rich-prose" style="font-size:1rem;line-height:1.7;color:var(--ink-2);">{{body}}</div>
      <a href="{{ctaHref}}" class="pt-cta" style="display:inline-block;margin-top:1.5rem;color:var(--accent-ink);text-decoration:underline;text-decoration-color:var(--color-gold);text-underline-offset:5px;font-family:var(--font-sans),sans-serif;font-size:0.875rem;">{{ctaLabel}}</a>
    </div>
  </div>
</section>`;

    case 'editorial_split': {
      const imageLeft = settings?.imagePosition === 'left';
      return `<section class="pt-editorial-split pt-section" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));border-top:1px solid var(--hairline);background:var(--surface);">
  <div class="pt-content" style="order:${imageLeft ? 2 : 1};padding:4.5rem 2.5rem;display:flex;flex-direction:column;justify-content:center;">
    <h2 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(2.5rem,3.6vw,4rem);color:var(--heading);line-height:1.06;margin-bottom:1.25rem;">{{title}}</h2>
    <div class="pt-prose rich-prose" style="font-size:1rem;line-height:1.75;color:var(--ink-2);max-width:48ch;">{{paragraphs}}</div>
    {{#if ctaLabel}}
    <a href="{{ctaHref}}" class="pt-cta" style="display:inline-block;margin-top:1.75rem;color:var(--heading);text-decoration:underline;text-decoration-color:var(--color-gold);text-underline-offset:6px;font-family:var(--font-sans),sans-serif;font-size:0.9rem;">{{ctaLabel}}</a>
    {{/if}}
  </div>
  <figure class="pt-media" style="order:${imageLeft ? 1 : 2};margin:0;min-height:420px;overflow:hidden;">
    <img class="pt-media-img" src="{{image}}" alt="{{imageAlt}}" style="width:100%;height:100%;object-fit:cover;display:block;" />
  </figure>
</section>`;
    }

    case 'contact_band':
      return `<section class="pt-contact-band pt-section" style="padding:6rem 1.5rem;background:var(--color-night);color:var(--color-night-ink);border-top:1px solid var(--color-night-line);">
  <div class="pt-container" style="max-width:1280px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:3rem;align-items:center;">
    <h2 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(3rem,4.5vw,5rem);line-height:1.04;color:var(--color-night-ink);">{{title}}</h2>
    <div class="pt-content">
      <div class="pt-prose rich-prose" style="font-size:1.05rem;line-height:1.65;color:var(--color-night-ink-2);max-width:42ch;">{{body}}</div>
      <button type="button" data-cms-inquire="general" class="pt-cta" style="margin-top:2rem;background:var(--color-rose-deep);color:#FFFFFF;padding:0.9rem 2rem;font-family:var(--font-sans),sans-serif;font-size:0.9rem;cursor:pointer;">{{ctaLabel}}</button>
    </div>
  </div>
</section>`;

    case 'featured_carousel':
    case 'catalog_gallery':
      return `<section class="pt-section" style="padding:5rem 1.5rem;background:var(--bg);color:var(--ink);">
  <div class="pt-container" style="max-width:1304px;margin:0 auto;">
    <header style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:1rem;border-bottom:1px solid var(--hairline);padding-bottom:1.25rem;margin-bottom:2.5rem;">
      <div>
        <h2 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(2.5rem,3.6vw,4rem);color:var(--heading);line-height:1.05;">{{title}}</h2>
        {{#if lead}}<div class="pt-prose rich-prose" style="margin-top:0.5rem;color:var(--ink-2);">{{lead}}</div>{{/if}}
      </div>
      <span style="font-family:var(--font-sans),sans-serif;font-size:0.85rem;color:var(--ink-3);">{{totalCount}} pieces</span>
    </header>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:2rem;">
      {{#each items}}
      <article class="pt-card" style="display:flex;flex-direction:column;">
        <a href="{{url}}" style="text-decoration:none;color:inherit;">
          <div style="border:1px solid var(--hairline);background:var(--surface);padding:0.45rem;aspect-ratio:4/5;overflow:hidden;">
            <img src="{{image}}" alt="{{alt}}" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy" />
          </div>
          <p style="margin-top:0.75rem;font-family:var(--font-sans),sans-serif;font-size:0.75rem;color:var(--gold-ink);">{{maison}} · {{year}}</p>
          <h3 style="margin-top:0.2rem;font-size:1.2rem;color:var(--heading);">{{title}}</h3>
        </a>
        <p style="margin-top:0.2rem;font-size:0.875rem;color:var(--ink-2);">{{spec}}</p>
        <div style="margin-top:auto;padding-top:1rem;display:flex;gap:1.25rem;align-items:center;">
          <button type="button" data-cms-inquire="{{id}}" style="border:1px solid var(--control-line);padding:0.5rem 1rem;font-family:var(--font-sans),sans-serif;font-size:0.8rem;color:var(--heading);background:transparent;cursor:pointer;">Inquire</button>
          <a href="{{url}}" style="font-family:var(--font-sans),sans-serif;font-size:0.8rem;color:var(--accent-ink);text-decoration:underline;">View details</a>
        </div>
      </article>
      {{/each}}
    </div>
  </div>
</section>`;

    case 'custom_form':
      return `<section class="pt-form-section pt-section" style="padding:5rem 1.5rem;background:var(--bg);color:var(--ink);">
  <div class="pt-container" style="max-width:680px;margin:0 auto;">
    <h2 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(2.5rem,4vw,3.75rem);color:var(--heading);line-height:1.06;">{{title}}</h2>
    <div class="pt-prose rich-prose" style="margin-top:0.75rem;color:var(--ink-2);">{{intro}}</div>
    <form data-cms-form="custom" data-cms-form-success="{{successMessage}}" class="pt-form" style="margin-top:2rem;display:grid;gap:1.25rem;">
      <label style="display:grid;gap:0.4rem;font-family:var(--font-sans),sans-serif;font-size:0.8rem;color:var(--heading);">
        <span>Full name *</span>
        <input type="text" name="name" required placeholder="Your name" style="border:1px solid var(--control-line);background:var(--surface);color:var(--ink);padding:0.65rem 0.85rem;" />
      </label>
      <label style="display:grid;gap:0.4rem;font-family:var(--font-sans),sans-serif;font-size:0.8rem;color:var(--heading);">
        <span>Email address *</span>
        <input type="email" name="email" required placeholder="you@example.com" style="border:1px solid var(--control-line);background:var(--surface);color:var(--ink);padding:0.65rem 0.85rem;" />
      </label>
      <label style="display:grid;gap:0.4rem;font-family:var(--font-sans),sans-serif;font-size:0.8rem;color:var(--heading);">
        <span>Message *</span>
        <textarea name="message" rows="4" required placeholder="Tell us how we can help…" style="border:1px solid var(--control-line);background:var(--surface);color:var(--ink);padding:0.65rem 0.85rem;"></textarea>
      </label>
      <button type="submit" class="pt-form-submit" style="justify-self:start;background:var(--btn-bg);color:var(--btn-ink);padding:0.8rem 1.75rem;font-family:var(--font-sans),sans-serif;font-size:0.875rem;cursor:pointer;">{{submitLabel}}</button>
    </form>
  </div>
</section>`;

    case 'product_detail':
      return `<section class="pt-section" style="padding:6rem 1.5rem;background:var(--bg);color:var(--ink);">
  <div class="pt-container" style="max-width:1280px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:3rem;">
    <div style="display:grid;gap:1rem;">
      <img src="{{image}}" alt="{{fullName}}" style="width:100%;border:1px solid var(--hairline);background:var(--surface);padding:0.5rem;object-fit:cover;" />
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.5rem;">
        {{#each gallery}}<img src="{{src}}" alt="{{alt}}" style="width:100%;aspect-ratio:1/1;object-fit:cover;border:1px solid var(--hairline);" />{{/each}}
      </div>
    </div>
    <div style="display:grid;align-content:start;gap:1rem;">
      <p style="font-family:var(--font-sans),sans-serif;font-size:0.8rem;color:var(--gold-ink);">{{maison}} · {{year}}</p>
      <h1 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(2.75rem,3.6vw,4.25rem);color:var(--heading);line-height:1.05;">{{title}}</h1>
      <p style="color:var(--ink-2);">{{spec}}</p>
      <div class="pt-prose rich-prose" style="color:var(--ink-2);line-height:1.7;">{{firstDescription}}</div>
      <button type="button" data-cms-inquire="{{id}}" style="justify-self:start;background:var(--btn-bg);color:var(--btn-ink);padding:0.85rem 1.75rem;font-family:var(--font-sans),sans-serif;font-size:0.875rem;cursor:pointer;">Ask about this bag</button>
    </div>
  </div>
</section>`;

    default: {
      const hasImage = Boolean(content && 'image' in content);
      return `<section class="pt-section" style="padding:5rem 1.5rem;background:var(--bg);color:var(--ink);border-top:1px solid var(--hairline);">
  <div class="pt-container" style="max-width:1280px;margin:0 auto;">
    <h2 class="pt-title" style="font-family:var(--font-script),serif;font-size:clamp(2.5rem,3.6vw,3.75rem);color:var(--heading);line-height:1.08;">{{title}}</h2>
    ${hasImage ? '<img src="{{image}}" alt="{{imageAlt}}" style="margin-top:1.5rem;max-width:100%;border:1px solid var(--hairline);" />' : ''}
    <div class="pt-prose rich-prose" style="margin-top:1.25rem;max-width:56ch;color:var(--ink-2);line-height:1.7;">{{body}}{{lead}}</div>
    {{#if ctaLabel}}
    <a href="{{ctaHref}}" class="pt-cta" style="display:inline-block;margin-top:1.5rem;color:var(--accent-ink);text-decoration:underline;text-underline-offset:5px;font-family:var(--font-sans),sans-serif;font-size:0.875rem;">{{ctaLabel}}</a>
    {{/if}}
  </div>
</section>`;
    }
  }
}
