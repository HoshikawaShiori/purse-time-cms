import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { catalogService } from '../../../services/catalog/catalogService';
import type { CustomFormContent, CustomFormSettings, FormFieldConfig } from '../../../types/cms';
import { isAdminPreviewPath } from '../../../utils/queryVariables';
import { BrandHeadingText } from '../../common/BrandHeadingText';
import { RichProse } from '../../common/RichProse';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

const DEFAULT_FIELDS: FormFieldConfig[] = [
  { id: 'f-name', name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
  { id: 'f-email', name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
  { id: 'f-message', name: 'message', label: 'Message', type: 'textarea', placeholder: 'Tell us which bag or question you have…', required: true, width: 'full' },
];

export const CustomFormSection: React.FC<
  SectionComponentProps<CustomFormContent, CustomFormSettings>
> = ({ content, settings }) => {
  const location = useLocation();
  const inAdminPreview = isAdminPreviewPath(location.pathname);
  const layout = settings?.layout ?? 'single';
  const fields = Array.isArray(content?.fields) && content.fields.length > 0 ? content.fields : DEFAULT_FIELDS;

  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

  const setFieldValue = (key: string, val: string | boolean) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }

    if (inAdminPreview) {
      setPreviewNotice('Form preview looks ready — submissions are sent live on the published page.');
      return;
    }

    const nameField = fields.find((f) => f.name.toLowerCase().includes('name')) ?? fields.find((f) => f.type === 'text');
    const emailField = fields.find((f) => f.type === 'email') ?? fields.find((f) => f.name.toLowerCase().includes('email'));
    const name = String((nameField ? values[nameField.name] : '') || 'Website Visitor').trim();
    const email = String((emailField ? values[emailField.name] : '') || '').trim();

    if (!email) {
      setError('Please enter your email address so we can reply.');
      return;
    }

    const lines: string[] = [];
    fields.forEach((f) => {
      if (f === nameField || f === emailField) return;
      const v = values[f.name];
      if (f.type === 'checkbox') {
        lines.push(`${f.label}: ${v ? 'Yes' : 'No'}`);
      } else if (typeof v === 'string' && v.trim()) {
        lines.push(`${f.label}: ${v.trim()}`);
      }
    });

    setSubmitting(true);
    setError(null);
    try {
      const res = await catalogService.submitInquiry({
        name,
        email,
        message: lines.join('\n') || content.title || 'Form submission',
      });
      setSubmittedRef(res.referenceId);
      setValues({});
    } catch {
      setError('Sorry, we could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'pt-form-input w-full border border-control bg-surface px-3.5 py-2.5 font-serif text-sm text-ink placeholder:text-ink-3 focus:border-rose focus:outline-none';

  const formCard = (
    <div className="border border-hairline bg-surface p-6 md:p-8">
      {submittedRef ? (
        <div className="pt-form-success grid gap-3 py-6 text-center" role="status">
          <CheckCircle2 className="mx-auto h-8 w-8 text-gold-ink" aria-hidden="true" />
          <h3 className="font-script text-3xl font-normal text-heading">
            {content.successTitle || 'Message received'}
          </h3>
          <p className="mx-auto max-w-[44ch] text-sm leading-relaxed text-ink-2">
            {content.successMessage ||
              'Thank you for writing in. We will review your note and reply by email shortly.'}
          </p>
          <p className="font-mono text-[11px] text-ink-3">Reference: {submittedRef}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="cursor-pointer border border-control px-4 py-2 font-sans text-xs font-medium text-heading hover:border-gold"
            >
              Send another message
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="pt-form grid gap-5">
          <div
            className={`grid gap-4 ${
              layout === 'two_column' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {fields.map((field) => {
              const colSpan =
                layout === 'two_column' && field.width !== 'half' ? 'md:col-span-2' : '';
              const fieldId = `pt-field-${field.id}`;
              const val = values[field.name];

              if (field.type === 'checkbox') {
                return (
                  <label
                    key={field.id}
                    htmlFor={fieldId}
                    className={`pt-form-field flex cursor-pointer items-start gap-2.5 pt-1 font-sans text-xs text-ink ${colSpan}`}
                  >
                    <input
                      id={fieldId}
                      type="checkbox"
                      name={field.name}
                      required={Boolean(field.required)}
                      checked={Boolean(val)}
                      onChange={(e) => setFieldValue(field.name, e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#B53555]"
                    />
                    <span>
                      {field.label}
                      {field.required && <span className="ml-0.5 text-rose">*</span>}
                    </span>
                  </label>
                );
              }

              return (
                <div key={field.id} className={`pt-form-field grid gap-1.5 ${colSpan}`}>
                  <label
                    htmlFor={fieldId}
                    className="pt-form-label font-sans text-xs font-medium text-heading"
                  >
                    {field.label}
                    {field.required && <span className="ml-0.5 text-rose">*</span>}
                  </label>

                  {field.type === 'textarea' ? (
                    <textarea
                      id={fieldId}
                      name={field.name}
                      rows={4}
                      required={Boolean(field.required)}
                      placeholder={field.placeholder}
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) => setFieldValue(field.name, e.target.value)}
                      className={`${inputCls} resize-y`}
                    />
                  ) : field.type === 'select' ? (
                    <select
                      id={fieldId}
                      name={field.name}
                      required={Boolean(field.required)}
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) => setFieldValue(field.name, e.target.value)}
                      className={inputCls}
                    >
                      <option value="">{field.placeholder || 'Select an option…'}</option>
                      {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={fieldId}
                      name={field.name}
                      type={field.type}
                      required={Boolean(field.required)}
                      placeholder={field.placeholder}
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) => setFieldValue(field.name, e.target.value)}
                      className={inputCls}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {error && (
            <p role="alert" className="border border-error/40 bg-error/10 px-3 py-2 font-sans text-xs text-error">
              {error}
            </p>
          )}
          {previewNotice && (
            <p role="status" className="border border-gold/40 bg-subtle px-3 py-2 font-sans text-xs text-ink-2">
              {previewNotice}
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="pt-form-submit inline-flex h-11 cursor-pointer items-center justify-center bg-btn px-7 font-sans text-sm font-medium text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover disabled:opacity-60"
            >
              {submitting ? 'Sending…' : content.submitLabel || 'Send message'}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <section
      id={settings?.anchorId || undefined}
      className="pt-form-section pt-section border-t border-hairline bg-bg py-16 lg:py-24"
    >
      <div
        className={`pt-container mx-auto w-full px-6 md:px-8 ${
          layout === 'split_intro'
            ? 'grid max-w-[1280px] grid-cols-1 items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16'
            : layout === 'two_column'
              ? 'max-w-[820px]'
              : 'max-w-[660px]'
        }`}
      >
        <div className={layout === 'split_intro' ? 'pt-2' : 'mb-8'}>
          <h2 className="pt-title font-script text-[clamp(2.6rem,2rem+2.2vw,4rem)] leading-[1.06] font-normal text-heading text-balance">
            <BrandHeadingText text={content.title || 'Get in touch'} />
          </h2>
          {content.intro && (
            <RichProse
              value={content.intro}
              className="pt-prose mt-3 max-w-[48ch] text-base leading-relaxed text-ink-2"
            />
          )}
        </div>
        {formCard}
      </div>
    </section>
  );
};
