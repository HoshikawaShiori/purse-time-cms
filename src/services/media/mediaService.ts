import { getDataProvider } from '../../providers';
import type { MediaAsset } from '../../providers/types';

export const mediaService = {
  listMedia(): Promise<MediaAsset[]> {
    return getDataProvider().listMedia();
  },
};
