import { getDataProvider } from '../../providers';
import type { NavigationConfig } from '../../types/site';

export const navigationService = {
  getNavigation(): Promise<NavigationConfig> {
    return getDataProvider().getNavigation();
  },
};
