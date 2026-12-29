import DOMPurify from 'dompurify';

let hooksInstalled = false;

function ensureDomPurifyHooks(): void {
  if (hooksInstalled || typeof window === 'undefined' || typeof DOMPurify?.addHook !== 'function') {
    return;
  }
  hooksInstalled = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if ('target' in node && node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer');
    }
    for (const attr of ['href', 'src', 'action', 'formaction']) {
      const val = node.getAttribute(attr);
      if (val) {
        const clean = val.replace(/[\u0000-\u001F\u007F]/g, '').trim();
        if (/^(?:javascript|vbscript|data\s*:\s*text\/html):/i.test(clean) || /^[/\\]{2,}/.test(clean)) {
          node.removeAttribute(attr);
        }
      }
    }
  });
}

const ALLOWED_TAGS = [
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'sub',
  'sup',
  'code',
  'pre',
  'a',
  'ul',
  'ol',
  'li',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'span',
  'div',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'class'];

const CUSTOM_ELEMENT_TAGS = [
  'section',
  'article',
  'aside',
  'header',
  'footer',
  'main',
  'nav',
  'div',
  'span',
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'small',
  'mark',
  'blockquote',
  'figure',
  'figcaption',
  'img',
  'picture',
  'source',
  'a',
  'button',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'form',
  'label',
  'input',
  'textarea',
  'select',
  'option',
  'optgroup',
  'fieldset',
  'legend',
];

const CUSTOM_ELEMENT_ATTR = [
  'class',
  'id',
  'style',
  'href',
  'target',
  'rel',
  'src',
  'srcset',
  'sizes',
  'alt',
  'width',
  'height',
  'loading',
  'decoding',
  'type',
  'role',
  'name',
  'value',
  'placeholder',
  'required',
  'disabled',
  'checked',
  'selected',
  'rows',
  'cols',
  'for',
  'min',
  'max',
  'step',
  'autocomplete',
  'aria-label',
  'aria-hidden',
  'data-cms-inquire',
  'data-cms-href',
  'data-cms-modal',
  'data-cms-scroll',
  'data-cms-form',
  'data-cms-form-success',
  'data-product-id',
  'data-product-slug',
];

export function isRichHtml(value: string | undefined | null): boolean {
  if (!value) return false;
  return /<\/?[a-z][\w:-]*(\s[^>]*)?>/i.test(value);
}

/** Converts an array of plain-text or HTML paragraphs into clean HTML for TipTap WYSIWYG. */
export function paragraphsToHtml(paragraphs: string[] | undefined | null): string {
  if (!Array.isArray(paragraphs) || paragraphs.length === 0) return '';
  return paragraphs
    .map((entry) => {
      const trimmed = (entry ?? '').trim();
      if (!trimmed) return '';
      if (isRichHtml(trimmed)) return trimmed;
      const escaped = trimmed
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<p>${escaped}</p>`;
    })
    .filter(Boolean)
    .join('');
}

/**
 * Sanitizes WYSIWYG HTML on the client via DOMPurify; during SSR prerender strips
 * any script/event handlers safely while keeping clean formatting tags.
 */
export function sanitizeRichHtml(raw: string): string {
  if (!raw) return '';
  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    ensureDomPurifyHooks();
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ALLOW_DATA_ATTR: false,
    });
  }
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Sanitizes custom element HTML templates (allows structural, media, and button tags
 * plus `data-cms-inquire` / `data-cms-href`, while strictly blocking scripts & event handlers).
 */
export function sanitizeCustomElementHtml(raw: string): string {
  if (!raw) return '';
  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    ensureDomPurifyHooks();
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: CUSTOM_ELEMENT_TAGS,
      ALLOWED_ATTR: CUSTOM_ELEMENT_ATTR,
      ALLOW_DATA_ATTR: false,
    });
  }
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}
