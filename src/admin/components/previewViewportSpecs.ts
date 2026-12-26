export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';
export type PreviewThemeMode = 'light' | 'dark' | 'both';
export type PreviewZoomMode = 'fit' | 'actual';

export const VIEWPORT_SPECS: Record<
  PreviewViewport,
  { width: number; height: number; label: string }
> = {
  desktop: { width: 1440, height: 900, label: 'Desktop' },
  tablet: { width: 768, height: 1024, label: 'Tablet' },
  mobile: { width: 390, height: 844, label: 'Mobile' },
};
