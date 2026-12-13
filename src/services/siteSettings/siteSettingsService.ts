import { getDataProvider } from '../../providers';
import type { SiteSettings } from '../../types/site';

export const siteSettingsService = {
  getSiteSettings(): Promise<SiteSettings> {
    return getDataProvider().getSiteSettings();
  },
};
