import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { ConfigurationSchemaField, FormFieldConfig } from '../../types/cms';
import { paragraphsToHtml } from '../../utils/sanitizeHtml';
import { FormFieldsEditor } from './FormFieldsEditor';
import { ImageUrlField } from './MediaPickerModal';
import { RichTextEditorField } from './RichTextEditorField';

interface SchemaFieldRendererProps {
  fields: ConfigurationSchemaField[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}

const RICH_TEXT_KEYS = new Set(['body', 'lead', 'subcopy', 'intro']);

/**
 * Schema-driven inspector form generator.
 * Automatically renders plain-English controls for any registered CMS element type,
 * using the TipTap WYSIWYG + HTML editor for editorial prose fields.
 */
export const SchemaFieldRenderer: React.FC<SchemaFieldRendererProps> = ({
  fields,
  values,
  onChange,
}) => {
  const inputCls =
    'h-9 w-full border border-control bg-surface px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none';

  return (
    <div className="grid min-w-0 gap-4">
      {fields.map((field) => {
        const val = values[field.key];

        if (field.type === 'richtext' || (field.type === 'textarea' && RICH_TEXT_KEYS.has(field.key))) {
          return (
            <RichTextEditorField
              key={field.key}
              label={field.label}
              value={typeof val === 'string' ? val : ''}
              onChange={(html) => onChange(field.key, html)}
              helpText={field.helpText}
            />
          );
        }

        if (field.type === 'textarea') {
          return (
            <div key={field.key} className="grid gap-1.5">
              <label className="font-sans text-xs font-medium text-heading">{field.label}</label>
              <textarea
                rows={3}
                value={typeof val === 'string' ? val : ''}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="w-full resize-y border border-control bg-surface p-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none"
              />
              {field.helpText && <p className="text-[11px] text-ink-3">{field.helpText}</p>}
            </div>
          );
        }

        if (field.type === 'boolean') {
          return (
            <label
              key={field.key}
              className="flex cursor-pointer items-center justify-between gap-3 border border-hairline bg-subtle px-3 py-2.5 font-sans text-xs text-ink"
            >
              <span className="font-medium text-heading">{field.label}</span>
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => onChange(field.key, e.target.checked)}
                className="h-4 w-4 accent-[#B53555]"
              />
            </label>
          );
        }

        if (field.type === 'select' && field.key === 'imagePosition') {
          const currentPos = val === 'left' ? 'left' : 'right';
          return (
            <div key={field.key} className="grid gap-1.5">
              <span className="font-sans text-xs font-medium text-heading">{field.label}</span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={field.label}>
                {(
                  [
                    { value: 'left', label: 'Image on Left' },
                    { value: 'right', label: 'Image on Right' },
                  ] as const
                ).map((opt) => {
                  const active = currentPos === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChange(field.key, opt.value)}
                      className={`flex cursor-pointer flex-col items-center gap-2 border p-2.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#B53555] bg-[#122A55] text-white'
                          : 'border-control bg-surface text-ink-2 hover:border-gold hover:text-heading'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-full items-stretch gap-1 border border-current/25 p-1"
                      >
                        {opt.value === 'left' ? (
                          <>
                            <span className="w-3/5 bg-current opacity-40" />
                            <span className="flex w-2/5 flex-col justify-center gap-1 px-0.5">
                              <span className="h-0.5 w-full bg-current opacity-70" />
                              <span className="h-0.5 w-4/5 bg-current opacity-50" />
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="flex w-2/5 flex-col justify-center gap-1 px-0.5">
                              <span className="h-0.5 w-full bg-current opacity-70" />
                              <span className="h-0.5 w-4/5 bg-current opacity-50" />
                            </span>
                            <span className="w-3/5 bg-current opacity-40" />
                          </>
                        )}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {field.helpText && <p className="text-[11px] text-ink-3">{field.helpText}</p>}
            </div>
          );
        }

        if (field.type === 'select') {
          return (
            <div key={field.key} className="grid gap-1.5">
              <label className="font-sans text-xs font-medium text-heading">{field.label}</label>
              <select
                value={val !== undefined && val !== null ? String(val) : ''}
                onChange={(e) => onChange(field.key, e.target.value)}
                className={inputCls}
              >
                {(field.options ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        if (field.type === 'number') {
          return (
            <div key={field.key} className="grid gap-1.5">
              <label className="font-sans text-xs font-medium text-heading">{field.label}</label>
              <input
                type="number"
                value={typeof val === 'number' ? val : ''}
                onChange={(e) =>
                  onChange(field.key, e.target.value === '' ? undefined : Number(e.target.value))
                }
                className={inputCls}
              />
            </div>
          );
        }

        if (field.type === 'image') {
          const url = typeof val === 'string' ? val : '';
          return (
            <ImageUrlField
              key={field.key}
              label={field.label}
              value={url}
              onChange={(nextUrl) => onChange(field.key, nextUrl)}
              helpText={field.helpText}
            />
          );
        }

        if (field.type === 'list') {
          if (field.key === 'paragraphs' && Array.isArray(val)) {
            const joined = paragraphsToHtml(val as string[]);
            return (
              <RichTextEditorField
                key={field.key}
                label={field.label}
                value={joined}
                onChange={(html) => onChange(field.key, [html])}
                helpText="Edit with formatting tools or switch to HTML view."
              />
            );
          }

          if (field.key === 'fields') {
            return (
              <div key={field.key} className="grid gap-1.5">
                <span className="font-sans text-xs font-medium text-heading">{field.label}</span>
                <FormFieldsEditor
                  fields={Array.isArray(val) ? (val as FormFieldConfig[]) : []}
                  onChange={(nextFields) => onChange(field.key, nextFields)}
                />
              </div>
            );
          }

          const arr = Array.isArray(val) ? val : [];
          const isObjectArray =
            arr.length > 0 && arr.every((item) => item && typeof item === 'object' && !Array.isArray(item));

          if (isObjectArray) {
            const items = arr as Array<Record<string, unknown>>;
            const sampleKeys = Object.keys(items[0] ?? {});
            const moveItem = (idx: number, dir: -1 | 1) => {
              const target = idx + dir;
              if (target < 0 || target >= items.length) return;
              const next = [...items];
              const [moved] = next.splice(idx, 1);
              next.splice(target, 0, moved);
              onChange(field.key, next);
            };
            const updateItem = (idx: number, k: string, v: unknown) => {
              const next = items.map((it, i) => (i === idx ? { ...it, [k]: v } : it));
              onChange(field.key, next);
            };
            const addItem = () => {
              const blank: Record<string, unknown> = {};
              sampleKeys.forEach((k) => {
                blank[k] = typeof items[0][k] === 'number' ? 0 : '';
              });
              onChange(field.key, [...items, blank]);
            };

            return (
              <div key={field.key} className="grid gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-medium text-heading">
                    {field.label} ({items.length})
                  </span>
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-gold"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add Item
                  </button>
                </div>

                <div className="grid min-w-0 gap-2">
                  {items.map((item, idx) => (
                    <div key={idx} className="grid min-w-0 gap-2 border border-hairline bg-subtle p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-heading">
                          Item {idx + 1}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            title="Move up"
                            className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === items.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            title="Move down"
                            className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onChange(field.key, items.filter((_, i) => i !== idx))}
                            title="Remove item"
                            className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-error"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {Object.keys(item).map((k) => {
                        const v = item[k];
                        const niceLabel = k
                          .replace(/([A-Z])/g, ' $1')
                          .replace(/[_-]+/g, ' ')
                          .replace(/^./, (c) => c.toUpperCase());
                        if (typeof v === 'string' && /image|img|photo|src/i.test(k)) {
                          return (
                            <ImageUrlField
                              key={k}
                              label={niceLabel}
                              value={v}
                              onChange={(url) => updateItem(idx, k, url)}
                              previewClassName="h-20"
                            />
                          );
                        }
                        if (typeof v === 'string' && (v.length > 70 || /body|desc|note|copy|text/i.test(k))) {
                          return (
                            <div key={k} className="grid gap-1">
                              <label className="text-[10px] text-ink-3">{niceLabel}</label>
                              <textarea
                                rows={2}
                                value={v}
                                onChange={(e) => updateItem(idx, k, e.target.value)}
                                className="w-full resize-y border border-control bg-surface p-2 text-xs text-ink focus:border-rose focus:outline-none"
                              />
                            </div>
                          );
                        }
                        if (typeof v === 'string' || typeof v === 'number') {
                          return (
                            <div key={k} className="grid gap-1">
                              <label className="text-[10px] text-ink-3">{niceLabel}</label>
                              <input
                                type={typeof v === 'number' ? 'number' : 'text'}
                                value={v}
                                onChange={(e) =>
                                  updateItem(
                                    idx,
                                    k,
                                    typeof v === 'number' ? Number(e.target.value) : e.target.value
                                  )
                                }
                                className="h-8 w-full border border-control bg-surface px-2 text-xs text-ink focus:border-rose focus:outline-none"
                              />
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  ))}
                </div>

                <details className="border border-hairline bg-bg">
                  <summary className="cursor-pointer px-3 py-2 text-[11px] text-ink-3 hover:text-heading">
                    Advanced: Edit Raw JSON
                  </summary>
                  <div className="border-t border-hairline p-2">
                    <textarea
                      rows={5}
                      value={JSON.stringify(val ?? [], null, 2)}
                      onChange={(e) => {
                        try {
                          onChange(field.key, JSON.parse(e.target.value));
                        } catch {
                          /* Keep typing until valid JSON */
                        }
                      }}
                      spellCheck={false}
                      className="w-full resize-y border border-control bg-surface p-2 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                    />
                  </div>
                </details>
              </div>
            );
          }

          return (
            <div key={field.key} className="grid gap-1.5">
              <label className="font-sans text-xs font-medium text-heading">{field.label}</label>
              <textarea
                rows={5}
                value={JSON.stringify(val ?? [], null, 2)}
                onChange={(e) => {
                  try {
                    onChange(field.key, JSON.parse(e.target.value));
                  } catch {
                    /* Keep typing until valid JSON */
                  }
                }}
                spellCheck={false}
                className="w-full resize-y border border-control bg-surface p-2 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
              />
              <p className="text-[11px] text-ink-3">Structured list items (JSON array).</p>
            </div>
          );
        }

        return (
          <div key={field.key} className="grid gap-1.5">
            <label className="font-sans text-xs font-medium text-heading">{field.label}</label>
            <input
              type={field.type === 'url' ? 'url' : 'text'}
              value={typeof val === 'string' ? val : ''}
              onChange={(e) => onChange(field.key, e.target.value)}
              className={inputCls}
            />
            {field.helpText && <p className="text-[11px] text-ink-3">{field.helpText}</p>}
          </div>
        );
      })}
    </div>
  );
};
