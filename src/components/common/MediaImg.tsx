import React from 'react';
import { useResolvedMediaUrl } from '../../hooks/useResolvedMediaUrl';

export interface MediaImgProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
}

/**
 * SSR-safe `<img>` wrapper that resolves local-mock `idb://media/<id>` uploads
 * into browser object URLs while passing regular image/CDN URLs through synchronously.
 */
export const MediaImg: React.FC<MediaImgProps> = ({ src, alt = '', ...rest }) => {
  const resolved = useResolvedMediaUrl(src);
  if (!resolved) return null;
  return <img src={resolved} alt={alt} {...rest} />;
};
