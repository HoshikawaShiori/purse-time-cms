import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { FormFieldConfig, FormFieldType } from '../../types/cms';

interface FormFieldsEditorProps {
  fields: FormFieldConfig[];
  onChange: (next: FormFieldConfig[]) => void;
}

const makeId = () => `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

const slugifyName = (label: string, fallback: string) => {
  const s = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return s || fallback;
};

const FORM_PRESETS: Array<{ label: string; fields: () => FormFieldConfig[] }> = [
  {
    label: 'Contact Form',
    fields: () => [
      { id: makeId(), name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
      { id: makeId(), name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
      { id: makeId(), name: 'message', label: 'Message', type: 'textarea', placeholder: 'How can we help?', required: true, width: 'full' },
    ],
  },
  {
    label: 'Bag Inquiry',
    fields: () => [
      { id: makeId(), name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
      { id: makeId(), name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
      { id: makeId(), name: 'bag_name', label: 'Bag of interest', type: 'text', placeholder: 'e.g. Hermès Kelly 25', required: true, width: 'full' },
      { id: makeId(), name: 'question', label: 'Question type', type: 'select', placeholder: 'Choose…', width: 'full', options: ['Availability', 'Condition & wear', 'Measurements', 'More photos'] },
      { id: makeId(), name: 'message', label: 'Notes', type: 'textarea', placeholder: 'Anything else you want to know?', width: 'full' },
    ],
  },
  {
    label: 'VIP Waitlist',
    fields: () => [
      { id: makeId(), name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
      { id: makeId(), name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
      { id: makeId(), name: 'brand', label: 'Preferred brand', type: 'select', placeholder: 'Any brand', width: 'half', options: ['Hermès', 'Chanel', 'Bottega Veneta', 'Loewe', 'Other'] },
      { id: makeId(), name: 'budget', label: 'Bag style / notes', type: 'text', placeholder: 'e.g. Mini flap, gold hardware', width: 'half' },
      { id: makeId(), name: 'updates', label: 'Email me when matching bags arrive', type: 'checkbox', required: true, width: 'full' },
    ],
  },
  {
    label: 'Callback Request',
    fields: () => [
      { id: makeId(), name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
      { id: makeId(), name: 'phone', label: 'Phone number', type: 'tel', placeholder: '+1 (555) 000-0000', required: true, width: 'half' },
      { id: makeId(), name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
      { id: makeId(), name: 'preferred_date', label: 'Preferred date', type: 'date', width: 'half' },
      { id: makeId(), name: 'notes', label: 'Best time / notes', type: 'textarea', placeholder: 'Preferred time zone or bag question', width: 'full' },
    ],
  },
];

const QUICK_ADD_FIELDS: Array<{ label: string; create: () => FormFieldConfig }> = [
  { label: '+ Name', create: () => ({ id: makeId(), name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' }) },
  { label: '+ Email', create: () => ({ id: makeId(), name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' }) },
  { label: '+ Phone', create: () => ({ id: makeId(), name: 'phone', label: 'Phone number', type: 'tel', placeholder: '+1 (555) 000-0000', width: 'half' }) },
  { label: '+ Dropdown', create: () => ({ id: makeId(), name: 'topic', label: 'Select option', type: 'select', placeholder: 'Choose…', options: ['Option 1', 'Option 2'], width: 'full' }) },
  { label: '+ Message', create: () => ({ id: makeId(), name: 'message', label: 'Message', type: 'textarea', placeholder: 'Write your message…', required: true, width: 'full' }) },
  { label: '+ Checkbox', create: () => ({ id: makeId(), name: 'agree', label: 'Keep me updated by email', type: 'checkbox', width: 'full' }) },
  { label: '+ Date', create: () => ({ id: makeId(), name: 'date', label: 'Preferred date', type: 'date', width: 'half' }) },
];

export const FormFieldsEditor: React.FC<FormFieldsEditorProps> = ({ fields, onChange }) => {
  const safeFields = Array.isArray(fields) ? fields : [];

  const updateField = (idx: number, patch: Partial<FormFieldConfig>) => {
    const next = safeFields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange(next);
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= safeFields.length) return;
    const next = [...safeFields];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const removeField = (idx: number) => {
    onChange(safeFields.filter((_, i) => i !== idx));
  };

  const inputCls =
    'h-8 w-full border border-control bg-surface px-2 font-sans text-xs text-ink focus:border-rose focus:outline-none';

  return (
    <div className="grid min-w-0 gap-3">
      {/* One-click Form Presets */}
      <div className="grid gap-1.5 border border-hairline bg-subtle p-2.5">
        <span className="font-sans text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
          Quick Form Presets
        </span>
        <div className="flex flex-wrap gap-1.5">
          {FORM_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.fields())}
              className="cursor-pointer border border-hairline bg-surface px-2 py-1 font-sans text-[11px] font-medium text-heading transition-colors hover:border-gold hover:bg-rose/8"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick-add Field Chips */}
      <div className="grid gap-1.5">
        <span className="font-sans text-[11px] font-medium text-heading">
          Add a field ({safeFields.length})
        </span>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_ADD_FIELDS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => onChange([...safeFields, chip.create()])}
              className="inline-flex cursor-pointer items-center gap-0.5 border border-dashed border-control bg-surface px-2 py-1 font-sans text-[11px] text-ink-2 transition-colors hover:border-rose hover:text-heading"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Field Cards */}
      <div className="grid gap-2">
        {safeFields.length === 0 ? (
          <div className="border border-dashed border-hairline bg-subtle p-4 text-center text-xs text-ink-3">
            No fields yet. Click a preset or field chip above to build your form.
          </div>
        ) : (
          safeFields.map((field, idx) => (
            <div key={field.id} className="grid gap-2 border border-hairline bg-subtle p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-sans text-[11px] font-semibold text-heading">
                  {idx + 1}. {field.label || 'Untitled field'}
                  {field.required && <span className="ml-0.5 text-rose">*</span>}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    title="Move field up"
                    className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === safeFields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    title="Move field down"
                    className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    title="Remove field"
                    className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-error"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="grid min-w-[125px] flex-1 gap-1">
                  <label className="text-[10px] text-ink-3">Label</label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => {
                      const label = e.target.value;
                      updateField(idx, {
                        label,
                        name: slugifyName(label, field.name || `field_${idx + 1}`),
                      });
                    }}
                    className={inputCls}
                  />
                </div>
                <div className="grid min-w-[110px] flex-1 gap-1">
                  <label className="text-[10px] text-ink-3">Type</label>
                  <select
                    value={field.type}
                    onChange={(e) =>
                      updateField(idx, { type: e.target.value as FormFieldType })
                    }
                    className={inputCls}
                  >
                    <option value="text">Short text</option>
                    <option value="email">Email</option>
                    <option value="tel">Phone</option>
                    <option value="textarea">Long message</option>
                    <option value="select">Dropdown</option>
                    <option value="checkbox">Checkbox</option>
                    <option value="date">Date</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div className="grid min-w-[140px] flex-1 gap-1">
                  <label className="text-[10px] text-ink-3">
                    {field.type === 'checkbox' ? 'Optional helper note' : 'Placeholder'}
                  </label>
                  <input
                    type="text"
                    value={field.placeholder ?? ''}
                    onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <select
                  aria-label="Field width"
                  value={field.width ?? 'full'}
                  onChange={(e) =>
                    updateField(idx, { width: e.target.value as 'full' | 'half' })
                  }
                  className="h-8 shrink-0 border border-control bg-surface px-2 text-[11px] text-ink"
                >
                  <option value="full">Full width</option>
                  <option value="half">Half width</option>
                </select>
                <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border border-hairline bg-surface px-2 text-[11px] text-heading">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    onChange={(e) => updateField(idx, { required: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#B53555]"
                  />
                  Required
                </label>
              </div>

              {field.type === 'select' && (
                <div className="grid gap-1">
                  <label className="text-[10px] text-ink-3">
                    Dropdown choices (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(field.options ?? []).join(', ')}
                    onChange={(e) =>
                      updateField(idx, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Option 1, Option 2, Option 3"
                    className={inputCls}
                  />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={() =>
          onChange([
            ...safeFields,
            {
              id: makeId(),
              name: `field_${safeFields.length + 1}`,
              label: 'New field',
              type: 'text',
              placeholder: '',
              width: 'full',
            },
          ])
        }
        className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 border border-dashed border-control bg-surface text-xs font-medium text-heading hover:border-gold"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add Custom Field
      </button>
    </div>
  );
};
