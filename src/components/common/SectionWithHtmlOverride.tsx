import React from 'react';
import { usePageDynamicData } from '../../context/PageDynamicDataContext';
import { resolveSectionComponent } from '../../registry/sectionRegistry';
import type { CustomElementDataSourceMode } from '../../types/cms';
import { CustomElementSection } from '../sections/CustomElementSection/CustomElementSection';

const COLLECTION_KEYS = new Set(['featured_carousel', 'catalog_gallery', 'new_arrivals_grid']);
const SINGLE_PRODUCT_KEYS = new Set(['product_detail', 'spotlight_piece']);

interface SectionWithHtmlOverrideProps {
  componentKey: string;
  instanceId: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
}

/**
 * Renders any registered CMS blueprint section — or, when the editor enabled
 * `settings.customHtmlEnabled` and supplied `settings.customHtmlTemplate`, renders
 * the customized HTML template bound to that blueprint's live content fields and data source.
 */
export const SectionWithHtmlOverride: React.FC<SectionWithHtmlOverrideProps> = ({
  componentKey,
  instanceId,
  content,
  settings,
}) => {
  const pageDynamic = usePageDynamicData();
  const customHtmlEnabled =
    componentKey !== 'custom_element' &&
    Boolean(settings?.customHtmlEnabled) &&
    typeof settings?.customHtmlTemplate === 'string' &&
    settings.customHtmlTemplate.trim().length > 0;

  if (customHtmlEnabled) {
    const inferredMode: CustomElementDataSourceMode = COLLECTION_KEYS.has(componentKey)
      ? 'collection'
      : SINGLE_PRODUCT_KEYS.has(componentKey) || pageDynamic.isDynamicPage
        ? 'single_product'
        : 'none';

    return (
      <CustomElementSection
        instanceId={instanceId}
        content={{
          title: String(content.title ?? content.heading ?? ''),
          htmlTemplate: settings.customHtmlTemplate as string,
          emptyHtml: '<p class="py-8 text-center text-sm text-ink-2">No matching items found.</p>',
        }}
        settings={{
          ...settings,
          dataSourceMode: inferredMode,
        }}
        extraVars={content}
      />
    );
  }

  const Component = resolveSectionComponent(componentKey);
  if (!Component) return null;

  return <Component instanceId={instanceId} content={content} settings={settings} />;
};
