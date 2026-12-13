export interface NavLinkItem {
  label: string;
  href: string;
  spyTarget?: string;
  action?: 'open_inquiry';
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
