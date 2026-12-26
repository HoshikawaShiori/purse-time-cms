import React, { useState } from 'react';
import { BellRing, Code2, Copy, FileText, Palette, SlidersHorizontal, Type } from 'lucide-react';
import { CmsModalView } from '../../components/layout/CustomModalHost';
import type {
  ElementThemeOverride,
  FormFieldConfig,
  GlobalElementRecord,
  MobileMenuBackdropStyle,
  MobileMenuCtaConfig,
  MobileMenuThemePreset,
  ModalSize,
  ModalTriggerRule,
} from '../../types/cms';
import { shortTriggerBadge } from '../../utils/modalTriggers';
import { ActionSettingsEditor } from './ActionSettingsEditor';
import { ColorField } from './ColorField';
import { CustomCssEditor } from './CustomCssEditor';
import { ElementThemeEditor } from './ElementThemeEditor';
import { FormFieldsEditor } from './FormFieldsEditor';
import { ImageUrlField } from './MediaPickerModal';
import { ModalTriggerRuleEditor } from './ModalTriggerEditor';
import {
  DualThemePreviewStage,
  PreviewThemeToggle,
  PreviewViewportToggle,
  type PreviewThemeMode,
  type PreviewViewport,
} from './ResponsivePreviewFrame';
import { RichTextEditorField } from './RichTextEditorField';

interface ModalEditorProps {
  item: GlobalElementRecord;
  allModals: GlobalElementRecord[];
  onChangeContent: (next: Record<string, unknown>) => void;
  onChangeSettings: (next: Record<string, unknown>) => void;
}

/** Interactive Live Preview using the real CmsModalView inside an isolated responsive iframe */
export const ModalLivePreview: React.FC<{ item: GlobalElementRecord }> = ({ item }) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [themeMode, setThemeMode] = useState<PreviewThemeMode>('light');

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PreviewViewportToggle value={viewport} onChange={setViewport} compact />
          <PreviewThemeToggle value={themeMode} onChange={setThemeMode} compact />
        </div>
        <span className="font-mono text-[10px] text-ink-3">
          Trigger: data-cms-modal=&quot;{item.id}&quot;
        </span>
      </div>

      <DualThemePreviewStage
        viewport={viewport}
        themeMode={themeMode}
        height={560}
        title={`Modal preview: ${item.name}`}
      >
        <div className="h-[560px] w-full overflow-y-auto bg-bg font-serif text-ink">
          <CmsModalView item={item} inlinePreview />
        </div>
      </DualThemePreviewStage>
    </div>
  );
};

/**
 * Dedicated visual editor for managed CMS Modals (`slot === 'modal'`).
 * Supports standard visual modal building (content, CTA action, embedded form, size, colors)
 * as well as Full Custom HTML & CSS modals.
 */
export const ModalEditor: React.FC<ModalEditorProps> = ({
  item,
  allModals,
  onChangeContent,
  onChangeSettings,
}) => {
  const [subTab, setSubTab] = useState<'content' | 'form' | 'triggers' | 'layout' | 'css'>('content');
  const [copiedTrigger, setCopiedTrigger] = useState(false);

  const isCustomHtml =
    item.componentKey === 'custom_element' ||
    (item.content.customHtmlMode === true && typeof item.content.htmlTemplate === 'string');

  const triggerRule = item.settings.trigger as ModalTriggerRule | undefined;
  const triggerBadge = shortTriggerBadge(triggerRule);

  const size = (item.settings.size as ModalSize | undefined) ?? 'md';
  const themePreset =
    (item.settings.themePreset as MobileMenuThemePreset | undefined) ?? 'ivory';
  const backdropStyle =
    (item.settings.backdropStyle as MobileMenuBackdropStyle | undefined) ?? 'blur';

  const primaryCta: MobileMenuCtaConfig =
    item.content.primaryCta && typeof item.content.primaryCta === 'object'
      ? (item.content.primaryCta as MobileMenuCtaConfig)
      : { enabled: false, label: 'Browse all bags', href: '/gallery', action: 'navigate' };

  const embedForm = Boolean(item.content.embedForm);
  const formFields: FormFieldConfig[] = Array.isArray(item.content.formFields)
    ? (item.content.formFields as FormFieldConfig[])
    : [];

  const copyTriggerAttr = () => {
    const snippet = `data-cms-modal="${item.id}"`;
    void navigator.clipboard?.writeText(snippet);
    setCopiedTrigger(true);
    setTimeout(() => setCopiedTrigger(false), 1800);
  };

  if (isCustomHtml) {
    return (
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border border-hairline bg-subtle px-3 py-2 text-xs">
          <span className="text-ink-2">
            Trigger from any button or HTML:{' '}
            <code className="font-mono text-heading">data-cms-modal=&quot;{item.id}&quot;</code>
          </span>
          <button
            type="button"
            onClick={copyTriggerAttr}
            className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-gold"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            {copiedTrigger ? 'Copied!' : 'Copy Trigger'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-heading">Modal Size</label>
            <select
              value={size}
              onChange={(e) => onChangeSettings({ ...item.settings, size: e.target.value })}
              className="h-9 border border-control bg-bg px-2.5 text-xs text-ink"
            >
              <option value="sm">Compact (440px)</option>
              <option value="md">Standard (600px)</option>
              <option value="lg">Wide (820px)</option>
              <option value="fullscreen">Full-Screen</option>
            </select>
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-heading">Backdrop Overlay</label>
            <select
              value={backdropStyle}
              onChange={(e) =>
                onChangeSettings({ ...item.settings, backdropStyle: e.target.value })
              }
              className="h-9 border border-control bg-bg px-2.5 text-xs text-ink"
            >
              <option value="dark">Dark Navy Dim</option>
              <option value="blur">Frosted Glass Blur</option>
              <option value="subtle">Subtle Light Dim</option>
            </select>
          </div>
        </div>

        <div className="grid gap-1.5">
          <label className="text-xs font-medium text-heading">Custom Modal HTML</label>
          <p className="text-[11px] text-ink-3">
            Add <code className="font-mono text-heading">data-cms-close-menu</code> on a button to
            close this modal, or <code className="font-mono text-heading">data-cms-form=&quot;modal&quot;</code>{' '}
            on a form.
          </p>
          <textarea
            rows={12}
            spellCheck={false}
            value={typeof item.content.htmlTemplate === 'string' ? item.content.htmlTemplate : ''}
            onChange={(e) =>
              onChangeContent({
                ...item.content,
                customHtmlMode: true,
                htmlTemplate: e.target.value,
              })
            }
            className="w-full resize-y border border-control bg-[#1A1918] p-3 font-mono text-xs leading-relaxed text-[#F2EDE4] focus:border-rose focus:outline-none"
          />
        </div>

        <ElementThemeEditor
          value={item.settings.themeOverride as ElementThemeOverride | undefined}
          onChange={(themeOverride) => onChangeSettings({ ...item.settings, themeOverride })}
        />
        <ModalTriggerRuleEditor
          scope="global"
          value={triggerRule}
          onChange={(trigger) => onChangeSettings({ ...item.settings, trigger })}
        />
        <CustomCssEditor
          componentKey="site_modal"
          value={typeof item.settings.customCss === 'string' ? item.settings.customCss : ''}
          onChange={(css) => onChangeSettings({ ...item.settings, customCss: css })}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {/* Copyable Trigger Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-hairline bg-subtle px-3 py-2 text-xs">
        <span className="text-ink-2">
          Select <strong>Open Modal → {item.name}</strong> on any button/link, or use{' '}
          <code className="font-mono text-heading">data-cms-modal=&quot;{item.id}&quot;</code>
        </span>
        <button
          type="button"
          onClick={copyTriggerAttr}
          className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-gold"
        >
          <Copy className="h-3 w-3" aria-hidden="true" />
          {copiedTrigger ? 'Copied!' : 'Copy Trigger'}
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1 border-b border-hairline text-xs font-medium">
        {(
          [
            ['content', Type, 'Content & Button'],
            ['form', FileText, `Embedded Form${embedForm ? ` (${formFields.length})` : ''}`],
            ['triggers', BellRing, triggerBadge ? `Triggers · ${triggerBadge.replace(/^Auto · /, '')}` : 'Auto Triggers'],
            ['layout', SlidersHorizontal, 'Size & Theme'],
            ['css', Code2, 'Custom CSS'],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2 transition-colors ${
              subTab === key
                ? 'border-[#B53555] text-heading'
                : 'border-transparent text-ink-3 hover:text-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {subTab === 'content' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Modal Heading</label>
              <input
                value={typeof item.content.title === 'string' ? item.content.title : ''}
                onChange={(e) => onChangeContent({ ...item.content, title: e.target.value })}
                placeholder="e.g. Request a closer look"
                className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Close Button Label</label>
              <input
                value={
                  typeof item.content.closeButtonLabel === 'string'
                    ? item.content.closeButtonLabel
                    : 'Close'
                }
                onChange={(e) =>
                  onChangeContent({ ...item.content, closeButtonLabel: e.target.value })
                }
                className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
          </div>

          <RichTextEditorField
            label="Modal Body Copy"
            value={typeof item.content.body === 'string' ? item.content.body : ''}
            onChange={(html) => onChangeContent({ ...item.content, body: html })}
          />

          <ImageUrlField
            label="Optional Banner Image"
            value={typeof item.content.image === 'string' ? item.content.image : ''}
            onChange={(url) => onChangeContent({ ...item.content, image: url })}
            previewClassName="h-28"
          />

          <div className="grid gap-3 border border-hairline bg-subtle/50 p-3.5">
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-heading">
              <span>Show Primary Action Button</span>
              <input
                type="checkbox"
                checked={Boolean(primaryCta.enabled)}
                onChange={(e) =>
                  onChangeContent({
                    ...item.content,
                    primaryCta: { ...primaryCta, enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#B53555]"
              />
            </label>

            {primaryCta.enabled && (
              <div className="grid gap-3">
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">Button Label</label>
                  <input
                    value={primaryCta.label}
                    onChange={(e) =>
                      onChangeContent({
                        ...item.content,
                        primaryCta: { ...primaryCta, label: e.target.value },
                      })
                    }
                    className="h-9 border border-control bg-surface px-3 text-xs text-ink"
                  />
                </div>
                <ActionSettingsEditor
                  title="When Button Is Clicked"
                  value={{
                    action: primaryCta.action,
                    href: primaryCta.href,
                    targetBlank: primaryCta.targetBlank,
                    sectionId: primaryCta.sectionId,
                    modalId: primaryCta.modalId,
                  }}
                  modals={allModals.filter((m) => m.id !== item.id)}
                  onChange={(nextAction) =>
                    onChangeContent({
                      ...item.content,
                      primaryCta: {
                        ...primaryCta,
                        action:
                          nextAction.action === 'link' ? 'navigate' : nextAction.action,
                        href: nextAction.href,
                        targetBlank: nextAction.targetBlank,
                        sectionId: nextAction.sectionId,
                        modalId: nextAction.modalId,
                      },
                    })
                  }
                  compact
                />
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'form' && (
        <div className="grid gap-4">
          <label className="flex cursor-pointer items-center justify-between border border-hairline bg-subtle p-3.5 text-xs font-semibold text-heading">
            <span>Include an Interactive Form Inside This Modal</span>
            <input
              type="checkbox"
              checked={embedForm}
              onChange={(e) => {
                const checked = e.target.checked;
                onChangeContent({
                  ...item.content,
                  embedForm: checked,
                  formFields:
                    checked && formFields.length === 0
                      ? [
                          { id: 'mf-1', name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
                          { id: 'mf-2', name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
                          { id: 'mf-3', name: 'message', label: 'Message', type: 'textarea', placeholder: 'How can we help?', required: true, width: 'full' },
                        ]
                      : formFields,
                });
              }}
              className="h-4 w-4 accent-[#B53555]"
            />
          </label>

          {embedForm && (
            <>
              <FormFieldsEditor
                fields={formFields}
                onChange={(nextFields) =>
                  onChangeContent({ ...item.content, formFields: nextFields })
                }
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">Submit Button Label</label>
                  <input
                    value={
                      typeof item.content.formSubmitLabel === 'string'
                        ? item.content.formSubmitLabel
                        : 'Send'
                    }
                    onChange={(e) =>
                      onChangeContent({ ...item.content, formSubmitLabel: e.target.value })
                    }
                    className="h-9 border border-control bg-bg px-3 text-xs text-ink"
                  />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">Success Confirmation Text</label>
                  <input
                    value={
                      typeof item.content.formSuccessMessage === 'string'
                        ? item.content.formSuccessMessage
                        : 'Thank you — we will reply by email shortly.'
                    }
                    onChange={(e) =>
                      onChangeContent({ ...item.content, formSuccessMessage: e.target.value })
                    }
                    className="h-9 border border-control bg-bg px-3 text-xs text-ink"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'triggers' && (
        <ModalTriggerRuleEditor
          scope="global"
          value={triggerRule}
          onChange={(trigger) => onChangeSettings({ ...item.settings, trigger })}
        />
      )}

      {subTab === 'layout' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Modal Size</label>
              <select
                value={size}
                onChange={(e) => onChangeSettings({ ...item.settings, size: e.target.value })}
                className="h-9 border border-control bg-bg px-3 text-xs text-ink"
              >
                <option value="sm">Compact (440px)</option>
                <option value="md">Standard (600px)</option>
                <option value="lg">Wide (820px)</option>
                <option value="fullscreen">Full-Screen</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Backdrop Overlay</label>
              <select
                value={backdropStyle}
                onChange={(e) =>
                  onChangeSettings({ ...item.settings, backdropStyle: e.target.value })
                }
                className="h-9 border border-control bg-bg px-3 text-xs text-ink"
              >
                <option value="dark">Dark Navy Dim</option>
                <option value="blur">Frosted Glass Blur</option>
                <option value="subtle">Subtle Light Dim</option>
              </select>
            </div>
          </div>

          <div className="grid gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-heading">
              <Palette className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
              Surface Theme
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['ivory', 'Ivory Parchment'],
                  ['navy', 'Midnight Navy'],
                  ['obsidian', 'Obsidian Dark'],
                  ['custom', 'Custom Colors'],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onChangeSettings({ ...item.settings, themePreset: preset })
                  }
                  className={`h-9 cursor-pointer border px-2 text-xs font-medium transition-colors ${
                    themePreset === preset
                      ? 'border-[#B53555] bg-[#122A55] text-white'
                      : 'border-control bg-surface text-heading hover:border-gold'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {themePreset === 'custom' && (
            <div className="grid grid-cols-1 gap-3 border border-hairline bg-subtle p-3 sm:grid-cols-2">
              <ColorField
                label="Background"
                value={String(item.settings.backgroundColor ?? '#FAF8F5')}
                fallbackHex="#FAF8F5"
                onChange={(v) => onChangeSettings({ ...item.settings, backgroundColor: v })}
              />
              <ColorField
                label="Heading & Main Text"
                value={String(item.settings.textColor ?? '#122A55')}
                fallbackHex="#122A55"
                onChange={(v) => onChangeSettings({ ...item.settings, textColor: v })}
              />
              <ColorField
                label="Secondary Text"
                value={String(item.settings.mutedTextColor ?? '#4E4A45')}
                fallbackHex="#4E4A45"
                onChange={(v) => onChangeSettings({ ...item.settings, mutedTextColor: v })}
              />
              <ColorField
                label="Accent Color"
                value={String(item.settings.accentColor ?? '#B47C2E')}
                fallbackHex="#B47C2E"
                onChange={(v) => onChangeSettings({ ...item.settings, accentColor: v })}
              />
            </div>
          )}

          <ElementThemeEditor
            value={item.settings.themeOverride as ElementThemeOverride | undefined}
            onChange={(themeOverride) => onChangeSettings({ ...item.settings, themeOverride })}
          />
        </div>
      )}

      {subTab === 'css' && (
        <CustomCssEditor
          componentKey="site_modal"
          value={typeof item.settings.customCss === 'string' ? item.settings.customCss : ''}
          onChange={(css) => onChangeSettings({ ...item.settings, customCss: css })}
        />
      )}
    </div>
  );
};
