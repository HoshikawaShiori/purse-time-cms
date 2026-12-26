import React from 'react';
import { Code2, RotateCcw } from 'lucide-react';
import { getElementCssParts } from '../../shared/elementCssParts';

interface CustomCssEditorProps {
  value: string | undefined;
  onChange: (css: string) => void;
  label?: string;
  compact?: boolean;
  /** Element componentKey (e.g. 'hero', 'catalog_gallery', 'site_header') to surface targetable `.pt-*` part chips */
  componentKey?: string;
}

const SNIPPETS: Array<{ label: string; code: string }> = [
  {
    label: 'Root (&)',
    code: '& {\n  background-color: #F6F4EF;\n}\n',
  },
  {
    label: 'Mobile @media',
    code: '@media (max-width: 768px) {\n  & {\n    padding-inline: 1rem;\n  }\n}\n',
  },
];

/**
 * Element-level scoped Custom CSS override editor.
 * CSS entered here is automatically scoped to `[data-cms-element="<id>"]` so it
 * applies cleanly to this element only, with live preview updates as you type.
 */
export const CustomCssEditor: React.FC<CustomCssEditorProps> = ({
  value,
  onChange,
  label = 'Custom CSS Override',
  compact = false,
  componentKey,
}) => {
  const css = value ?? '';
  const partDescriptors = getElementCssParts(componentKey);

  const appendSnippet = (snippet: string) => {
    const next = css.trim() ? `${css.trimEnd()}\n\n${snippet}` : snippet;
    onChange(next);
  };

  return (
    <div className="grid gap-2.5 border border-hairline bg-subtle p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Code2 className="h-3.5 w-3.5 text-gold-ink" />
          <span className="font-sans text-xs font-semibold text-heading">{label}</span>
        </div>
        {css.trim() && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear custom CSS"
            className="inline-flex h-6 cursor-pointer items-center gap-1 px-1.5 text-[11px] text-ink-3 hover:text-error"
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      <p className="font-sans text-[11px] leading-relaxed text-ink-3">
        Scoped automatically to this element only. Click any reusable part class below to insert a
        ready-to-edit rule, or use <code className="font-mono text-heading">&amp;</code> for the
        wrapper.
      </p>

      {partDescriptors.length > 0 && (
        <div className="grid gap-1.5 border border-hairline bg-surface p-2.5">
          <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
            Targetable Part Classes
          </span>
          <div className="flex flex-wrap gap-1.5">
            {partDescriptors.map((part) => (
              <button
                key={part.selector}
                type="button"
                title={`Insert rule for ${part.label} (${part.selector})`}
                onClick={() => appendSnippet(`${part.selector} {\n  ${part.sample}\n}\n`)}
                className="cursor-pointer border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] text-heading transition-colors hover:border-rose hover:bg-rose/10 hover:text-rose"
              >
                + {part.selector}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {SNIPPETS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => appendSnippet(s.code)}
            className="cursor-pointer border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-2 hover:border-gold hover:text-heading"
          >
            + {s.label}
          </button>
        ))}
      </div>

      <textarea
        rows={compact ? 5 : 7}
        spellCheck={false}
        value={css}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`/* Example: scoped only to this element */\n.pt-section {\n  background: #FAF8F4;\n}\n.pt-title {\n  letter-spacing: 0.04em;\n}`}
        aria-label={label}
        className="w-full resize-y border border-control bg-[#1A1918] p-2.5 font-mono text-[11px] leading-relaxed text-[#F2EDE4] placeholder:text-[#8E877E] focus:border-rose focus:outline-none"
      />
    </div>
  );
};
