import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import { catalogService } from '../../services/catalog/catalogService';
import { resolveMenuPalette } from '../../shared/menuTheme';
import type {
  ElementThemeOverride,
  FormFieldConfig,
  GlobalElementRecord,
  MobileMenuBackdropStyle,
  MobileMenuCtaConfig,
  MobileMenuThemePreset,
  ModalSize,
} from '../../types/cms';
import { isAdminPreviewPath } from '../../utils/queryVariables';
import { sanitizeUrl } from '../../utils/url';
import { ActionTrigger } from '../common/ActionTrigger';
import { BrandHeadingText } from '../common/BrandHeadingText';
import { CustomHtmlSlot } from '../common/CustomHtmlSlot';
import { CloseIcon } from '../common/Icons';
import { MediaImg } from '../common/MediaImg';
import { RichProse } from '../common/RichProse';
import { ScopedElementFrame } from '../common/ScopedElementFrame';

function getModalSizeClass(size?: ModalSize): string {
  switch (size) {
    case 'sm':
      return 'max-w-[440px]';
    case 'lg':
      return 'max-w-[820px]';
    case 'fullscreen':
      return 'max-w-none min-h-full';
    default:
      return 'max-w-[600px]';
  }
}

function getBackdropClass(style?: MobileMenuBackdropStyle): string {
  switch (style) {
    case 'blur':
      return 'backdrop:bg-black/50 backdrop:backdrop-blur-sm';
    case 'subtle':
      return 'backdrop:bg-black/30';
    default:
      return 'backdrop:bg-[#121620]/70';
  }
}

interface CmsModalViewProps {
  item: GlobalElementRecord;
  onClose?: () => void;
  /** Renders the modal open inline inside an Admin preview frame (without calling showModal). */
  inlinePreview?: boolean;
}

/**
 * Renders any managed CMS Modal (`slot === 'modal'`), supporting both:
 * - Standard Visual Modal (title, rich body, optional image, optional embedded live form, primary CTA)
 * - Full Custom HTML Modal
 */
export const CmsModalView: React.FC<CmsModalViewProps> = ({
  item,
  onClose,
  inlinePreview = false,
}) => {
  const location = useLocation();
  const inAdminPreview = inlinePreview || isAdminPreviewPath(location.pathname);

  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

  const customCss =
    typeof item.settings?.customCss === 'string' ? item.settings.customCss : undefined;
  const themeOverride =
    item.settings?.themeOverride && typeof item.settings.themeOverride === 'object'
      ? (item.settings.themeOverride as ElementThemeOverride)
      : undefined;

  const isCustomHtml =
    item.componentKey === 'custom_element' ||
    (item.content.customHtmlMode === true && typeof item.content.htmlTemplate === 'string');

  const size = (item.settings.size as ModalSize | undefined) ?? 'md';
  const sizeCls = getModalSizeClass(size);
  const palette = resolveMenuPalette({
    themePreset: (item.settings.themePreset as MobileMenuThemePreset | undefined) ?? 'ivory',
    backgroundColor: item.settings.backgroundColor as string | undefined,
    textColor: item.settings.textColor as string | undefined,
    mutedTextColor: item.settings.mutedTextColor as string | undefined,
    accentColor: item.settings.accentColor as string | undefined,
  });

  const title =
    typeof item.content.title === 'string' && item.content.title.trim()
      ? item.content.title
      : item.name;
  const body = typeof item.content.body === 'string' ? item.content.body : '';
  const image = sanitizeUrl(typeof item.content.image === 'string' ? item.content.image : '', '');
  const imageAlt = typeof item.content.imageAlt === 'string' ? item.content.imageAlt : title;
  const closeLabel =
    typeof item.content.closeButtonLabel === 'string' && item.content.closeButtonLabel.trim()
      ? item.content.closeButtonLabel
      : 'Close';

  const embedForm = Boolean(item.content.embedForm);
  const formFields: FormFieldConfig[] = Array.isArray(item.content.formFields)
    ? (item.content.formFields as FormFieldConfig[])
    : [];
  const formSubmitLabel =
    typeof item.content.formSubmitLabel === 'string' && item.content.formSubmitLabel.trim()
      ? item.content.formSubmitLabel
      : 'Send';
  const formSuccessMessage =
    typeof item.content.formSuccessMessage === 'string' && item.content.formSuccessMessage.trim()
      ? item.content.formSuccessMessage
      : 'Thank you — we received your note and will reply by email shortly.';

  const primaryCta =
    item.content.primaryCta && typeof item.content.primaryCta === 'object'
      ? (item.content.primaryCta as MobileMenuCtaConfig)
      : null;

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    if (inAdminPreview) {
      setPreviewNotice('Modal form preview validated — live submissions send on the published site.');
      return;
    }
    const nameField =
      formFields.find((f) => f.name.toLowerCase().includes('name')) ??
      formFields.find((f) => f.type === 'text');
    const emailField =
      formFields.find((f) => f.type === 'email') ??
      formFields.find((f) => f.name.toLowerCase().includes('email'));
    const name = String((nameField ? formValues[nameField.name] : '') || 'Website Visitor').trim();
    const email = String((emailField ? formValues[emailField.name] : '') || '').trim();
    if (!email) {
      setFormError('Please enter your email address.');
      return;
    }
    const lines: string[] = [`Modal: ${item.name}`];
    formFields.forEach((f) => {
      if (f === nameField || f === emailField) return;
      const v = formValues[f.name];
      if (f.type === 'checkbox') lines.push(`${f.label}: ${v ? 'Yes' : 'No'}`);
      else if (typeof v === 'string' && v.trim()) lines.push(`${f.label}: ${v.trim()}`);
    });
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await catalogService.submitInquiry({
        name,
        email,
        message: lines.join('\n'),
      });
      setSubmittedRef(res.referenceId);
      setFormValues({});
    } catch {
      setFormError('Could not send your submission. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const panel = (
    <ScopedElementFrame
      instanceId={`modal-${item.id}`}
      customCss={customCss}
      themeOverride={themeOverride}
      className={`w-full ${sizeCls}`}
    >
      <div
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          borderColor: palette.border,
        }}
        className={`pt-modal relative w-full border shadow-2xl ${
          size === 'fullscreen' ? 'min-h-full' : ''
        }`}
      >
        {isCustomHtml && typeof item.content.htmlTemplate === 'string' ? (
          <div className="relative">
            {!item.content.htmlTemplate.includes('data-cms-close-menu') && (
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                style={{ borderColor: palette.border, color: palette.text, backgroundColor: palette.bg }}
                className="pt-modal-close absolute top-4 right-4 z-10 inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 font-sans text-xs font-medium hover:border-rose hover:bg-rose hover:text-white"
              >
                <span>{closeLabel}</span>
                <CloseIcon />
              </button>
            )}
            <CustomHtmlSlot
              html={item.content.htmlTemplate}
              title={title}
              previewOnly={inlinePreview}
              onCloseMenu={onClose}
            />
          </div>
        ) : (
          <div className="flex flex-col">
            <div
              style={{ borderColor: palette.border }}
              className="pt-modal-header flex items-center justify-between gap-4 border-b px-6 py-4"
            >
              <h2
                style={{ color: palette.text }}
                className="pt-modal-title font-script text-3xl leading-tight font-normal md:text-4xl"
              >
                <BrandHeadingText text={title} />
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                style={{ borderColor: palette.border, color: palette.text }}
                className="pt-modal-close inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 border px-3 font-sans text-xs font-medium transition-colors hover:border-rose hover:bg-rose hover:text-white"
              >
                <span>{closeLabel}</span>
                <CloseIcon />
              </button>
            </div>

            {image && (
              <div className="pt-modal-media max-h-60 overflow-hidden border-b" style={{ borderColor: palette.border }}>
                <MediaImg
                  src={image}
                  alt={imageAlt}
                  className="h-full max-h-60 w-full object-cover"
                />
              </div>
            )}

            <div className="grid gap-5 p-6">
              {body && (
                <div style={{ color: palette.muted }} className="pt-modal-body text-sm leading-relaxed">
                  <RichProse value={body} />
                </div>
              )}

              {embedForm && formFields.length > 0 && (
                submittedRef ? (
                  <div
                    role="status"
                    style={{ borderColor: palette.border }}
                    className="grid gap-2 border p-5 text-center"
                  >
                    <CheckCircle2 className="mx-auto h-7 w-7" style={{ color: palette.accent }} />
                    <p className="text-sm leading-relaxed">{formSuccessMessage}</p>
                    <p className="font-mono text-[11px] opacity-75">Ref: {submittedRef}</p>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void handleFormSubmit(e)}
                    className="pt-modal-form grid gap-3.5"
                  >
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {formFields.map((field) => {
                        const span = field.width === 'half' ? '' : 'sm:col-span-2';
                        const fVal = formValues[field.name];
                        const inputStyle: React.CSSProperties = {
                          borderColor: palette.border,
                          backgroundColor: palette.isLight ? '#FFFFFF' : 'rgba(255,255,255,0.06)',
                          color: palette.text,
                        };
                        if (field.type === 'checkbox') {
                          return (
                            <label
                              key={field.id}
                              className={`flex cursor-pointer items-start gap-2 font-sans text-xs ${span}`}
                            >
                              <input
                                type="checkbox"
                                required={Boolean(field.required)}
                                checked={Boolean(fVal)}
                                onChange={(e) =>
                                  setFormValues((p) => ({ ...p, [field.name]: e.target.checked }))
                                }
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
                          <div key={field.id} className={`grid gap-1 ${span}`}>
                            <label className="font-sans text-[11px] font-medium" style={{ color: palette.text }}>
                              {field.label}
                              {field.required && <span className="ml-0.5 text-rose">*</span>}
                            </label>
                            {field.type === 'textarea' ? (
                              <textarea
                                rows={3}
                                required={Boolean(field.required)}
                                placeholder={field.placeholder}
                                value={typeof fVal === 'string' ? fVal : ''}
                                onChange={(e) =>
                                  setFormValues((p) => ({ ...p, [field.name]: e.target.value }))
                                }
                                style={inputStyle}
                                className="w-full resize-y border px-3 py-2 font-serif text-sm focus:border-rose focus:outline-none"
                              />
                            ) : field.type === 'select' ? (
                              <select
                                required={Boolean(field.required)}
                                value={typeof fVal === 'string' ? fVal : ''}
                                onChange={(e) =>
                                  setFormValues((p) => ({ ...p, [field.name]: e.target.value }))
                                }
                                style={inputStyle}
                                className="h-10 w-full border px-3 font-serif text-sm focus:border-rose focus:outline-none"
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
                                type={field.type}
                                required={Boolean(field.required)}
                                placeholder={field.placeholder}
                                value={typeof fVal === 'string' ? fVal : ''}
                                onChange={(e) =>
                                  setFormValues((p) => ({ ...p, [field.name]: e.target.value }))
                                }
                                style={inputStyle}
                                className="h-10 w-full border px-3 font-serif text-sm focus:border-rose focus:outline-none"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {formError && (
                      <p role="alert" className="font-sans text-xs text-error">
                        {formError}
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
                        className="pt-modal-cta inline-flex h-11 cursor-pointer items-center justify-center bg-rose-deep px-6 font-sans text-sm font-medium text-white transition-colors hover:bg-gold-deep disabled:opacity-60"
                      >
                        {submitting ? 'Sending…' : formSubmitLabel}
                      </button>
                    </div>
                  </form>
                )
              )}

              {primaryCta?.enabled && primaryCta.label?.trim() && (
                <div className="pt-1">
                  <ActionTrigger
                    action={primaryCta.action}
                    href={primaryCta.href}
                    targetBlank={primaryCta.targetBlank}
                    sectionId={primaryCta.sectionId}
                    modalId={primaryCta.modalId}
                    onAfterTrigger={onClose}
                    className="pt-modal-cta inline-flex min-h-11 items-center justify-center bg-rose-deep px-6 font-sans text-sm font-medium text-white transition-colors hover:bg-gold-deep"
                  >
                    {primaryCta.label}
                  </ActionTrigger>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ScopedElementFrame>
  );

  if (inlinePreview) {
    return (
      <div
        className={`flex min-h-full w-full items-center justify-center bg-[#0B172F]/45 ${
          size === 'fullscreen' ? 'p-0' : 'p-6'
        }`}
      >
        {panel}
      </div>
    );
  }

  return panel;
};

/**
 * Persistent storefront host for all CMS-managed modals (`slot === 'modal'`).
 * Triggered via `openModal(modalId)` from any button, nav link, section CTA, or `data-cms-modal`.
 */
export const CustomModalHost: React.FC = () => {
  const { globalElements, activeModalId, closeModal } = useShowroom();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const activeModal = activeModalId
    ? globalElements.find((g) => g.slot === 'modal' && g.id === activeModalId) ?? null
    : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeModal) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activeModal]);

  if (!activeModal) {
    return <dialog ref={dialogRef} className="hidden" aria-hidden="true" />;
  }

  const size = (activeModal.settings.size as ModalSize | undefined) ?? 'md';
  const backdropCls = getBackdropClass(
    activeModal.settings.backdropStyle as MobileMenuBackdropStyle | undefined
  );

  return (
    <dialog
      ref={dialogRef}
      id={`cms-modal-${activeModal.id}`}
      aria-label={
        typeof activeModal.content.title === 'string' && activeModal.content.title.trim()
          ? activeModal.content.title
          : activeModal.name
      }
      onCancel={(e) => {
        e.preventDefault();
        closeModal();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
      className={`dialog-anim fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none items-center justify-center overflow-y-auto border-0 bg-transparent ${
        size === 'fullscreen' ? 'p-0' : 'p-4 md:p-6'
      } ${backdropCls}`}
    >
      <CmsModalView item={activeModal} onClose={closeModal} />
    </dialog>
  );
};
