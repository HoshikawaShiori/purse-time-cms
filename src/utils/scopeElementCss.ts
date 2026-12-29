/**
 * Safely scopes user-authored CSS to a single CMS element instance via
 * `[data-cms-element="<scopeId>"]`.
 *
 * Supports:
 * - Bare declarations (e.g. `background: #faf6ee; padding: 3rem;`)
 * - Plain element/class selectors (e.g. `h2 { color: #B53555; }`)
 * - Explicit `&` or `:scope` selectors (e.g. `& .card { border-color: #B47C2E; }`)
 * - Nested `@media` / `@supports` / `@container` blocks
 * - Leaves `@keyframes` inner stops (`from`, `to`, `50%`) untouched
 */

function escapeAttrValue(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-');
}

function stripUnsafeCss(raw: string): string {
  return raw
    .replace(/<\/style/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/@charset\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/behavior\s*:[^;}\n]*/gi, '')
    .replace(/-moz-binding\s*:[^;}\n]*/gi, '')
    .replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^)]*\)/gi, 'none');
}

function splitSelectors(selectorList: string): string[] {
  const result: string[] = [];
  let current = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i];
    if (quote) {
      current += ch;
      if (ch === quote && selectorList[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === '(') {
      parenDepth += 1;
      current += ch;
    } else if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
    } else if (ch === '[') {
      bracketDepth += 1;
      current += ch;
    } else if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      current += ch;
    } else if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      if (current.trim()) result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

function prefixSelector(selector: string, scopeAttr: string): string {
  const trimmed = selector.trim();
  if (!trimmed) return '';
  if (trimmed.includes('&') || trimmed.includes(':scope')) {
    return trimmed.replace(/&|:scope/g, scopeAttr);
  }
  return `${scopeAttr} ${trimmed}`;
}

function scopeBlockList(css: string, scopeAttr: string): string {
  let out = '';
  let i = 0;
  const len = css.length;

  while (i < len) {
    /* Skip whitespace */
    while (i < len && /\s/.test(css[i])) {
      out += css[i];
      i += 1;
    }
    if (i >= len) break;

    /* Preserve comments */
    if (css[i] === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) break;
      out += css.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    /* Read prelude up to '{' or ';' */
    const start = i;
    let quote: '"' | "'" | null = null;
    while (i < len) {
      const ch = css[i];
      if (quote) {
        if (ch === quote && css[i - 1] !== '\\') quote = null;
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        i += 1;
        continue;
      }
      if (ch === '{' || ch === ';') break;
      i += 1;
    }

    const prelude = css.slice(start, i).trim();
    if (i >= len) {
      if (prelude) out += `${scopeAttr} { ${prelude} }`;
      break;
    }

    if (css[i] === ';') {
      /* Bare declaration at root level */
      if (prelude) {
        out += `${scopeAttr} { ${prelude}; }\n`;
      }
      i += 1;
      continue;
    }

    /* css[i] === '{' -> find matching '}' */
    const bodyStart = i + 1;
    let depth = 1;
    i += 1;
    quote = null;
    while (i < len && depth > 0) {
      const ch = css[i];
      if (quote) {
        if (ch === quote && css[i - 1] !== '\\') quote = null;
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '{') {
        depth += 1;
      } else if (ch === '}') {
        depth -= 1;
      }
      i += 1;
    }

    const body = css.slice(bodyStart, depth === 0 ? i - 1 : i);
    const lowerPrelude = prelude.toLowerCase();

    if (
      lowerPrelude.startsWith('@media') ||
      lowerPrelude.startsWith('@supports') ||
      lowerPrelude.startsWith('@container') ||
      lowerPrelude.startsWith('@layer')
    ) {
      out += `${prelude} {\n${scopeBlockList(body, scopeAttr)}\n}\n`;
    } else if (lowerPrelude.startsWith('@keyframes') || lowerPrelude.startsWith('@-webkit-keyframes')) {
      out += `${prelude} {${body}}\n`;
    } else if (lowerPrelude.startsWith('@')) {
      /* Skip unsupported global at-rules like @font-face or @charset inside element override */
      continue;
    } else {
      const scopedSelectors = splitSelectors(prelude)
        .map((sel) => prefixSelector(sel, scopeAttr))
        .filter(Boolean)
        .join(', ');
      if (scopedSelectors) {
        out += `${scopedSelectors} {${body}}\n`;
      }
    }
  }

  return out;
}

export function getElementScopeId(instanceId: string): string {
  return escapeAttrValue(instanceId);
}

export function scopeElementCss(rawCss: string | undefined | null, instanceId: string): string {
  if (!rawCss || !rawCss.trim()) return '';
  const cleaned = stripUnsafeCss(rawCss).trim();
  if (!cleaned) return '';

  const scopeId = escapeAttrValue(instanceId);
  const scopeAttr = `[data-cms-element="${scopeId}"]`;

  /* If user entered bare declarations without any `{` or `}`, wrap in scope selector */
  if (!cleaned.includes('{') && !cleaned.includes('}')) {
    return `${scopeAttr} {\n${cleaned}\n}`;
  }

  return scopeBlockList(cleaned, scopeAttr).trim();
}
