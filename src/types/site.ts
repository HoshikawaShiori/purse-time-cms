export type ActionBehavior = 'navigate' | 'scroll_section' | 'open_modal' | 'open_inquiry';

export interface NavLinkItem {
  label: string;
  href: string;
  spyTarget?: string;
  /** Click behavior: navigate to URL (default), smooth-scroll to a section anchor, open a managed CMS modal, or open the built-in Inquiry modal. */
  action?: ActionBehavior;
  /** When action is 'navigate', open link in a new browser tab */
  targetBlank?: boolean;
  /** Target section anchor ID when action is 'scroll_section' (e.g. "featured", "contact") */
  sectionId?: string;
  /** Target CMS Modal global element ID (or "inquiry") when action is 'open_modal' */
  modalId?: string;
  /** Optional short badge or descriptor shown beside the link (e.g. "New", "4 pieces") */
  badge?: string;
  /** Optional nested links that render as a dropdown menu (Header) or expandable sub-menu (Side/Mobile Menu) */
  children?: NavLinkItem[];
}

export interface NavLinkGroup {
  heading: string;
  links: NavLinkItem[];
}

export interface NavigationConfig {
  topStart: NavLinkItem[];
  topEnd: NavLinkItem[];
  modalPrimary: NavLinkItem[];
  modalGroups: NavLinkGroup[];
  footerGroups: NavLinkGroup[];
}

export type CustomFontFormat = 'woff2' | 'woff' | 'truetype' | 'opentype' | 'stylesheet';

export interface CustomFontAsset {
  id: string;
  name: string;
  sourceType: 'upload' | 'url';
  url: string;
  format?: CustomFontFormat;
  fileName?: string;
  sizeBytes?: number;
}

export interface SiteTypographySettings {
  headingFont?: string;
  bodyFont?: string;
  uiFont?: string;
  baseFontSizePx?: number;
  customFonts?: CustomFontAsset[];
}

export interface SiteColorSettings {
  navy?: string;
  rose?: string;
  roseDeep?: string;
  gold?: string;
  background?: string;
  surface?: string;
  text?: string;
  mutedText?: string;
  darkBackground?: string;
  darkSurface?: string;
  darkText?: string;
  darkMutedText?: string;
}

export type CrmProviderKey = 'custom' | 'hubspot' | 'segment' | 'salesforce' | 'zoho';

export interface SiteTrackingSettings {
  firstPartyEnabled?: boolean;
  pixelFallbackEnabled?: boolean;
  respectDnt?: boolean;
  ga4MeasurementId?: string;
  gtmContainerId?: string;
  metaPixelId?: string;
  crmProvider?: CrmProviderKey;
  crmWebhookUrl?: string;
  crmWebhookSecret?: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  footerTagline: string;
  copyright: string;
  disclaimer: string;
  modalFooterLeft: string;
  modalFooterRight: string;
  logos: {
    black: string;
    white: string;
    color: string;
  };
  typography?: SiteTypographySettings;
  colors?: SiteColorSettings;
  tracking?: SiteTrackingSettings;
}

export interface InquiryPayload {
  pieceId?: string;
  pieceSlug?: string;
  pieceName?: string;
  name: string;
  email: string;
  message?: string;
}

export interface InquiryResult {
  status: 'sent';
  referenceId: string;
  receivedAt: string;
}
