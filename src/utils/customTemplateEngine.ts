import type { ProductRecord } from '../types/catalog';
import type { CustomElementDataSourceMode } from '../types/cms';
import { isRichHtml, paragraphsToHtml, sanitizeCustomElementHtml, sanitizeRichHtml } from './sanitizeHtml';

export interface CustomElementStarter {
  id: string;
  name: string;
  mode: CustomElementDataSourceMode;
  description: string;
  title: string;
  htmlTemplate: string;
  customCss: string;
}

export const TEMPLATE_TOKENS: Record<
  CustomElementDataSourceMode,
  Array<{ label: string; token: string }>
> = {
  none: [
    { label: 'Section Title', token: '{{sectionTitle}}' },
    { label: 'Inquiry Button', token: '<button type="button" data-cms-inquire="general">Inquire</button>' },
  ],
  collection: [
    { label: 'Loop Listings', token: '{{#each items}}\n  <!-- item card -->\n{{/each}}' },
    { label: 'Piece Title', token: '{{title}}' },
    { label: 'Brand', token: '{{maison}}' },
    { label: 'Image URL', token: '{{image}}' },
    { label: 'Detail Link', token: '{{url}}' },
    { label: 'Year', token: '{{year}}' },
    { label: 'Material', token: '{{material}}' },
    { label: 'Hardware', token: '{{hardware}}' },
    { label: 'Spec Summary', token: '{{spec}}' },
    { label: 'Condition', token: '{{condition}}' },
    { label: 'Inquire Trigger', token: 'data-cms-inquire="{{id}}"' },
    { label: 'Total Count', token: '{{totalCount}}' },
  ],
  single_product: [
    { label: 'Piece Title', token: '{{title}}' },
    { label: 'Full Name', token: '{{fullName}}' },
    { label: 'Brand', token: '{{maison}}' },
    { label: 'Hero Image', token: '{{image}}' },
    { label: 'Year', token: '{{year}}' },
    { label: 'Origin', token: '{{origin}}' },
    { label: 'Material', token: '{{material}}' },
    { label: 'Hardware', token: '{{hardware}}' },
    { label: 'Spec Summary', token: '{{spec}}' },
    { label: 'Condition', token: '{{condition}}' },
    { label: 'Description', token: '{{firstDescription}}' },
    { label: 'Detail Link', token: '{{url}}' },
    { label: 'Loop Photos', token: '{{#each gallery}}\n  <img src="{{src}}" alt="{{alt}}" />\n{{/each}}' },
    { label: 'Inquire Trigger', token: 'data-cms-inquire="{{id}}"' },
  ],
};

export const CUSTOM_ELEMENT_STARTERS: CustomElementStarter[] = [
  {
    id: 'starter-static-editorial',
    name: 'Text Callout Banner',
    mode: 'none',
    description: 'Simple custom text and call-to-action section.',
    title: 'About Our Bags',
    htmlTemplate: `<section class="ce-band">
  <div class="ce-container">
    <h2 class="ce-title">{{sectionTitle}}</h2>
    <p class="ce-lead">We check every bag in person for leather condition, neat stitching, and authentic hardware before listing it.</p>
    <div class="ce-actions">
      <a href="/gallery" class="ce-link">Browse all bags</a>
      <button type="button" data-cms-inquire="general" class="ce-btn">Contact us</button>
    </div>
  </div>
</section>`,
    customCss: `& .ce-band {
  padding: 5rem 1.5rem;
  background: #FAF8F4;
  border-top: 1px solid #E5DFD5;
  border-bottom: 1px solid #E5DFD5;
}
& .ce-container {
  max-width: 1180px;
  margin: 0 auto;
}
& .ce-title {
  font-family: var(--font-script), serif;
  font-size: clamp(2.75rem, 4vw, 4rem);
  color: #122A55;
  line-height: 1.06;
}
& .ce-lead {
  margin-top: 1.25rem;
  max-width: 54ch;
  font-size: 1.05rem;
  color: #4A4743;
  line-height: 1.7;
}
& .ce-actions {
  margin-top: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  align-items: center;
}
& .ce-btn {
  padding: 0.75rem 1.5rem;
  background: #122A55;
  color: #FFFFFF;
  font-size: 0.875rem;
  cursor: pointer;
}
& .ce-btn:hover {
  background: #B53555;
}
& .ce-link {
  color: #122A55;
  text-decoration: underline;
  text-decoration-color: #B47C2E;
  text-underline-offset: 5px;
  font-size: 0.9rem;
}`,
  },
  {
    id: 'starter-collection-grid',
    name: 'Custom Product Grid',
    mode: 'collection',
    description: '3-column custom grid pulling live handbags from your catalog.',
    title: 'Featured Handbags',
    htmlTemplate: `<section class="ce-gallery">
  <div class="ce-container">
    <header class="ce-head">
      <h2 class="ce-title">{{sectionTitle}}</h2>
      <span class="ce-count">{{totalCount}} bags available</span>
    </header>
    <div class="ce-grid">
      {{#each items}}
      <article class="ce-card">
        <a href="{{url}}" class="ce-media-link">
          <div class="ce-frame">
            <img src="{{image}}" alt="{{alt}}" loading="lazy" />
          </div>
          <p class="ce-maison">{{maison}} · {{year}}</p>
          <h3 class="ce-card-title">{{title}}</h3>
        </a>
        <p class="ce-spec">{{spec}}</p>
        <div class="ce-card-foot">
          <button type="button" data-cms-inquire="{{id}}" class="ce-inquire">Ask about this bag</button>
          <a href="{{url}}" class="ce-details">View details</a>
        </div>
      </article>
      {{/each}}
    </div>
  </div>
</section>`,
    customCss: `& .ce-gallery {
  padding: 4.5rem 1.5rem;
}
& .ce-container {
  max-width: 1280px;
  margin: 0 auto;
}
& .ce-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  border-bottom: 1px solid #E5DFD5;
  padding-bottom: 1.25rem;
  margin-bottom: 2.5rem;
}
& .ce-title {
  font-family: var(--font-script), serif;
  font-size: clamp(2.5rem, 3.8vw, 3.75rem);
  color: #122A55;
  line-height: 1.05;
}
& .ce-count {
  font-size: 0.875rem;
  color: #6B655D;
}
& .ce-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 2.25rem 2rem;
}
& .ce-card {
  display: flex;
  flex-direction: column;
}
& .ce-frame {
  border: 1px solid #E5DFD5;
  background: #FFFFFF;
  padding: 0.5rem;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  margin-bottom: 0.9rem;
}
& .ce-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
& .ce-maison {
  font-size: 0.8rem;
  color: #8A5B1C;
}
& .ce-card-title {
  margin-top: 0.2rem;
  font-size: 1.2rem;
  color: #122A55;
  font-weight: 500;
}
& .ce-spec {
  margin-top: 0.25rem;
  font-size: 0.85rem;
  color: #6B655D;
}
& .ce-card-foot {
  margin-top: auto;
  padding-top: 1rem;
  display: flex;
  gap: 1.25rem;
  align-items: center;
}
& .ce-inquire {
  border: 1px solid #C8BEB0;
  padding: 0.5rem 1rem;
  font-size: 0.82rem;
  color: #122A55;
  cursor: pointer;
}
& .ce-inquire:hover {
  background: #B53555;
  border-color: #B53555;
  color: #FFFFFF;
}
& .ce-details {
  font-size: 0.82rem;
  color: #4A4743;
  text-decoration: underline;
  text-decoration-color: #B47C2E;
  text-underline-offset: 4px;
}`,
  },
  {
    id: 'starter-collection-list',
    name: 'Compact Bag List',
    mode: 'collection',
    description: 'Simple horizontal list of handbags from your catalog.',
    title: 'Current Bags',
    htmlTemplate: `<section class="ce-index">
  <div class="ce-container">
    <h2 class="ce-title">{{sectionTitle}}</h2>
    <div class="ce-list">
      {{#each items}}
      <div class="ce-row">
        <img src="{{image}}" alt="{{alt}}" class="ce-thumb" loading="lazy" />
        <div class="ce-meta">
          <p class="ce-maison">{{maison}} · {{year}}</p>
          <a href="{{url}}" class="ce-name">{{title}}</a>
          <p class="ce-spec">{{material}} · {{hardware}}</p>
        </div>
        <div class="ce-row-actions">
          <button type="button" data-cms-inquire="{{id}}" class="ce-inquire">Inquire</button>
          <a href="{{url}}" class="ce-link">Details</a>
        </div>
      </div>
      {{/each}}
    </div>
  </div>
</section>`,
    customCss: `& .ce-index {
  padding: 4rem 1.5rem;
}
& .ce-container {
  max-width: 1100px;
  margin: 0 auto;
}
& .ce-title {
  font-family: var(--font-script), serif;
  font-size: clamp(2.5rem, 3.5vw, 3.5rem);
  color: #122A55;
  margin-bottom: 2rem;
}
& .ce-row {
  display: grid;
  grid-template-columns: 76px 1fr auto;
  gap: 1.5rem;
  align-items: center;
  padding: 1.25rem 0;
  border-top: 1px solid #E5DFD5;
}
& .ce-row:last-child {
  border-bottom: 1px solid #E5DFD5;
}
& .ce-thumb {
  width: 76px;
  height: 92px;
  object-fit: cover;
  border: 1px solid #E5DFD5;
}
& .ce-maison {
  font-size: 0.78rem;
  color: #8A5B1C;
}
& .ce-name {
  display: block;
  font-size: 1.15rem;
  color: #122A55;
  font-weight: 500;
}
& .ce-spec {
  font-size: 0.85rem;
  color: #6B655D;
}
& .ce-row-actions {
  display: flex;
  gap: 1rem;
  align-items: center;
}
& .ce-inquire {
  background: #122A55;
  color: #FFFFFF;
  padding: 0.55rem 1.1rem;
  font-size: 0.8rem;
  cursor: pointer;
}
& .ce-inquire:hover {
  background: #B53555;
}
& .ce-link {
  font-size: 0.82rem;
  color: #122A55;
  text-decoration: underline;
  text-decoration-color: #B47C2E;
  text-underline-offset: 4px;
}`,
  },
  {
    id: 'starter-single-spotlight',
    name: 'Single Bag Feature',
    mode: 'single_product',
    description: 'Highlight one handbag (or a URL-selected bag) with its main details.',
    title: 'Featured Bag',
    htmlTemplate: `<section class="ce-spotlight">
  <div class="ce-spot-grid">
    <div class="ce-spot-media">
      <div class="ce-spot-frame">
        <img src="{{image}}" alt="{{alt}}" />
      </div>
    </div>
    <div class="ce-spot-body">
      <p class="ce-kicker">{{maison}} · {{origin}} · {{year}}</p>
      <h2 class="ce-spot-title">{{title}}</h2>
      <p class="ce-spot-desc">{{firstDescription}}</p>
      <dl class="ce-specs">
        <div><dt>Material</dt><dd>{{material}}</dd></div>
        <div><dt>Hardware</dt><dd>{{hardware}}</dd></div>
        <div><dt>Condition</dt><dd>{{condition}}</dd></div>
      </dl>
      <div class="ce-spot-actions">
        <button type="button" data-cms-inquire="{{id}}" class="ce-btn">Ask about this bag</button>
        <a href="{{url}}" class="ce-link">View full details</a>
      </div>
    </div>
  </div>
</section>`,
    customCss: `& .ce-spotlight {
  padding: 5rem 1.5rem;
  background: #FAF8F4;
  border-top: 1px solid #E5DFD5;
  border-bottom: 1px solid #E5DFD5;
}
& .ce-spot-grid {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 3.5rem;
  align-items: center;
}
& .ce-spot-frame {
  border: 1px solid #E5DFD5;
  background: #FFFFFF;
  padding: 0.75rem;
  aspect-ratio: 4 / 5;
  overflow: hidden;
}
& .ce-spot-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
& .ce-kicker {
  font-size: 0.85rem;
  color: #8A5B1C;
}
& .ce-spot-title {
  margin-top: 0.5rem;
  font-family: var(--font-script), serif;
  font-size: clamp(2.6rem, 4vw, 4rem);
  color: #122A55;
  line-height: 1.06;
}
& .ce-spot-desc {
  margin-top: 1.25rem;
  font-size: 1rem;
  line-height: 1.7;
  color: #3D3A36;
}
& .ce-specs {
  margin-top: 1.75rem;
  border-top: 1px solid #E5DFD5;
  padding-top: 1.25rem;
  display: grid;
  gap: 0.65rem;
}
& .ce-specs > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.88rem;
}
& .ce-specs dt {
  color: #7A736A;
}
& .ce-specs dd {
  color: #122A55;
  font-weight: 500;
  text-align: right;
}
& .ce-spot-actions {
  margin-top: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  align-items: center;
}
& .ce-btn {
  background: #122A55;
  color: #FFFFFF;
  padding: 0.8rem 1.5rem;
  font-size: 0.875rem;
  cursor: pointer;
}
& .ce-btn:hover {
  background: #B53555;
}
& .ce-link {
  color: #122A55;
  text-decoration: underline;
  text-decoration-color: #B47C2E;
  text-underline-offset: 5px;
  font-size: 0.875rem;
}`,
  },
  {
    id: 'starter-static-form',
    name: 'Interactive Contact Form',
    mode: 'none',
    description: 'Ready-to-use contact or inquiry form that submits directly via the showroom inquiry service.',
    title: 'Send us a note',
    htmlTemplate: `<section class="ce-form-band">
  <div class="ce-form-wrap">
    <h2 class="ce-form-title">{{sectionTitle}}</h2>
    <p class="ce-form-lead">Questions about a bag, measurements, or availability? Leave your details and we will reply by email.</p>
    <form data-cms-form="contact" data-cms-form-success="Thank you — we received your message and will reply by email shortly." class="ce-form">
      <div class="ce-form-row">
        <label class="ce-field">
          <span>Full name *</span>
          <input type="text" name="name" required placeholder="Your name" />
        </label>
        <label class="ce-field">
          <span>Email address *</span>
          <input type="email" name="email" required placeholder="you@example.com" />
        </label>
      </div>
      <label class="ce-field">
        <span>Topic</span>
        <select name="topic">
          <option value="General question">General question</option>
          <option value="Bag availability">Bag availability</option>
          <option value="Condition & measurements">Condition &amp; measurements</option>
        </select>
      </label>
      <label class="ce-field">
        <span>Message *</span>
        <textarea name="message" rows="4" required placeholder="Tell us how we can help…"></textarea>
      </label>
      <button type="submit" class="ce-form-submit">Send message</button>
    </form>
  </div>
</section>`,
    customCss: `& .ce-form-band {
  padding: 4.5rem 1.5rem;
  background: var(--bg);
  color: var(--ink);
}
& .ce-form-wrap {
  max-width: 680px;
  margin: 0 auto;
}
& .ce-form-title {
  font-family: var(--font-script), serif;
  font-size: clamp(2.5rem, 4vw, 3.75rem);
  color: var(--heading);
  line-height: 1.06;
}
& .ce-form-lead {
  margin-top: 0.75rem;
  font-size: 1rem;
  color: var(--ink-2);
  line-height: 1.65;
}
& .ce-form {
  margin-top: 2rem;
  display: grid;
  gap: 1.25rem;
}
& .ce-form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1.25rem;
}
& .ce-field {
  display: grid;
  gap: 0.4rem;
  font-family: var(--font-sans), sans-serif;
  font-size: 0.8rem;
  color: var(--heading);
}
& .ce-field input,
& .ce-field select,
& .ce-field textarea {
  width: 100%;
  border: 1px solid var(--control-line);
  background: var(--surface);
  color: var(--ink);
  padding: 0.65rem 0.85rem;
  font-family: var(--font-serif), serif;
  font-size: 0.95rem;
}
& .ce-form-submit {
  justify-self: start;
  background: var(--btn-bg);
  color: var(--btn-ink);
  padding: 0.8rem 1.75rem;
  font-family: var(--font-sans), sans-serif;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}
& .ce-form-submit:hover {
  background: var(--btn-bg-hover);
}`,
  },
];

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function productToTemplateVars(item: ProductRecord): Record<string, string> {
  return {
    id: item.id,
    slug: item.slug,
    url: `/product/${encodeURIComponent(item.slug)}`,
    title: item.title,
    fullName: item.fullName,
    maison: item.maison,
    maisonKey: item.maisonKey,
    origin: item.origin,
    year: String(item.year),
    silhouette: item.silhouette,
    hardwareType: item.hardwareType,
    material: item.material,
    hardware: item.hardware,
    spec: item.spec,
    condition: item.condition,
    image: item.image,
    alt: item.alt || item.fullName,
    featured: item.featured ? 'Priority' : '',
    firstDescription: item.description?.[0] ?? '',
    descriptionText: (item.description ?? []).join(' '),
  };
}

const RICH_HTML_TEMPLATE_KEYS = new Set([
  'firstDescription',
  'descriptionText',
  'descriptionHtml',
  'body',
  'lead',
  'subcopy',
  'intro',
  'paragraphs',
]);

function interpolateFlat(template: string, vars: Record<string, string>): string {
  /* Process simple {{#if key}}...{{/if}} conditionals first */
  const withIfs = template.replace(
    /\{\{#if\s+([a-zA-Z0-9_]+)\}\}([\s\S]*?)\{\{\/if\}\}/g,
    (_, key: string, inner: string) => (vars[key]?.trim() ? inner : '')
  );

  return withIfs.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
    if (!Object.prototype.hasOwnProperty.call(vars, key)) return '';
    const val = vars[key];
    if (RICH_HTML_TEMPLATE_KEYS.has(key) && isRichHtml(val)) {
      return sanitizeRichHtml(val);
    }
    return escapeHtml(val);
  });
}

export interface CustomTemplateContext {
  sectionTitle?: string;
  items?: ProductRecord[];
  totalCount?: number;
  currentPage?: number;
  totalPages?: number;
  product?: ProductRecord | null;
  /** Additional blueprint content fields exposed as `{{fieldKey}}` template tokens. */
  extraVars?: Record<string, unknown>;
}

/**
 * Evaluates a user-authored custom HTML template against static, blueprint, collection,
 * or single-listing data without `eval` and sanitizes the result via DOMPurify.
 */
export function renderCustomElementTemplate(
  template: string,
  ctx: CustomTemplateContext
): string {
  if (!template || !template.trim()) return '';

  const extraFlat: Record<string, string> = {};
  if (ctx.extraVars) {
    Object.entries(ctx.extraVars).forEach(([k, v]) => {
      if (v === null || v === undefined) return;
      if (k === 'paragraphs' && Array.isArray(v)) {
        extraFlat[k] = paragraphsToHtml(v as string[]);
      } else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        extraFlat[k] = String(v);
      }
    });
  }

  const rootVars: Record<string, string> = {
    ...extraFlat,
    sectionTitle: ctx.sectionTitle ?? extraFlat.title ?? '',
    totalCount: String(ctx.totalCount ?? ctx.items?.length ?? 0),
    pageCount: String(ctx.items?.length ?? 0),
    currentPage: String(ctx.currentPage ?? 1),
    totalPages: String(ctx.totalPages ?? 1),
    ...(ctx.product ? productToTemplateVars(ctx.product) : {}),
  };

  /* Expand {{#each items}}...{{/each}} */
  let rendered = template.replace(
    /\{\{#each\s+items\}\}([\s\S]*?)\{\{\/each\}\}/g,
    (_, inner: string) => {
      const list = ctx.items ?? [];
      return list
        .map((prod, index) =>
          interpolateFlat(inner, {
            ...rootVars,
            ...productToTemplateVars(prod),
            index: String(index + 1),
          })
        )
        .join('');
    }
  );

  /* Expand {{#each gallery}}...{{/each}} for single-product mode */
  rendered = rendered.replace(
    /\{\{#each\s+gallery\}\}([\s\S]*?)\{\{\/each\}\}/g,
    (_, inner: string) => {
      const photos = ctx.product?.gallery ?? [];
      return photos
        .map((photo, index) =>
          interpolateFlat(inner, {
            ...rootVars,
            src: photo.src,
            thumb: photo.thumb || photo.src,
            alt: photo.alt || ctx.product?.fullName || '',
            index: String(index + 1),
          })
        )
        .join('');
    }
  );

  rendered = interpolateFlat(rendered, rootVars);
  return sanitizeCustomElementHtml(rendered);
}
