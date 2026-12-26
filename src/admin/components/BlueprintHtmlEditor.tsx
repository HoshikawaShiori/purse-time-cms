import React from 'react';
import { Code2, RotateCcw } from 'lucide-react';
import {
  generateBlueprintStarterHtml,
  getBlueprintTokens,
} from '../../utils/blueprintHtmlTemplates';

interface BlueprintHtmlEditorProps {
  componentKey: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  onChangeSettings: (next: Record<string, unknown>) => void;
}

/**
 * Lets editors customize the HTML markup of ANY showroom Blueprint section while keeping
 * its visual Content inputs and live data source bound via `{{field}}` tokens.
 */
export const BlueprintHtmlEditor: React.FC<BlueprintHtmlEditorProps> = ({
  componentKey,
  content,
  settings,
  onChangeSettings,
}) => {
  const enabled = Boolean(settings.customHtmlEnabled);
  const template =
    typeof settings.customHtmlTemplate === 'string' ? settings.customHtmlTemplate : '';
  const tokens = getBlueprintTokens(componentKey);

  const handleToggle = (checked: boolean) => {
    const starter =
      checked && !template.trim()
        ? generateBlueprintStarterHtml(componentKey, content, settings)
        : template;
    onChangeSettings({
      ...settings,
      customHtmlEnabled: checked,
      customHtmlTemplate: starter,
    });
  };

  const handleLoadStarter = () => {
    onChangeSettings({
      ...settings,
      customHtmlEnabled: true,
      customHtmlTemplate: generateBlueprintStarterHtml(componentKey, content, settings),
    });
  };

  const insertToken = (token: string) => {
    const next = template ? `${template}\n${token}` : token;
    onChangeSettings({
      ...settings,
      customHtmlEnabled: true,
      customHtmlTemplate: next,
    });
  };

  return (
    <div className="grid gap-2.5 border border-hairline bg-subtle p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Code2 className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
          <span className="font-sans text-xs font-semibold text-heading">
            Blueprint HTML Override
          </span>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-sans text-[11px] font-medium text-heading">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => handleToggle(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#B53555]"
          />
          Customize HTML
        </label>
      </div>

      <p className="font-sans text-[11px] leading-relaxed text-ink-3">
        Edit this blueprint&apos;s HTML directly while keeping your Content fields synced via{' '}
        <code className="font-mono text-heading">{'{{token}}'}</code> placeholders. Turn off to
        restore the default React layout anytime.
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleLoadStarter}
          className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 font-sans text-[11px] font-medium text-heading hover:border-gold"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          {template.trim() ? 'Reset to Blueprint HTML' : 'Load Blueprint HTML'}
        </button>
      </div>

      {enabled && (
        <>
          <div className="grid gap-1 border border-hairline bg-surface p-2">
            <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
              Insert Field Tokens
            </span>
            <div className="flex flex-wrap gap-1">
              {tokens.map((t) => (
                <button
                  key={`${t.label}-${t.token}`}
                  type="button"
                  onClick={() => insertToken(t.token)}
                  className="cursor-pointer border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] text-heading hover:border-rose hover:text-rose"
                >
                  + {t.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={10}
            spellCheck={false}
            aria-label="Blueprint Custom HTML Template"
            value={template}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                customHtmlEnabled: true,
                customHtmlTemplate: e.target.value,
              })
            }
            placeholder="<section class='pt-section'>&#10;  <h2>{{title}}</h2>&#10;</section>"
            className="w-full resize-y border border-control bg-[#1A1918] p-2.5 font-mono text-[11px] leading-relaxed text-[#F2EDE4] placeholder:text-[#8E877E] focus:border-rose focus:outline-none"
          />
        </>
      )}
    </div>
  );
};
