import React from 'react';
import { Globe } from 'lucide-react';

interface SeoPreviewCardProps {
  siteUrl: string;
  path: string;
  metaTitle: string;
  metaDescription: string;
  ogImage?: string;
}

/**
 * Live Google Search & Social preview card so non-technical editors immediately see
 * how their page or handbag will look in search results.
 */
export const SeoPreviewCard: React.FC<SeoPreviewCardProps> = ({
  siteUrl,
  path,
  metaTitle,
  metaDescription,
  ogImage,
}) => {
  const cleanOrigin = siteUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const titleLen = metaTitle.trim().length;
  const descLen = metaDescription.trim().length;

  return (
    <div className="grid gap-3 border border-hairline bg-subtle p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-heading">
          <Globe className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
          Search Engine Preview
        </span>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className={titleLen > 60 ? 'text-error' : 'text-ink-3'}>Title: {titleLen}/60</span>
          <span className={descLen > 160 ? 'text-error' : 'text-ink-3'}>Desc: {descLen}/160</span>
        </div>
      </div>

      <div className="border border-hairline bg-surface p-3.5">
        <p className="truncate font-mono text-[11px] text-ink-3">
          {cleanOrigin}
          {cleanPath}
        </p>
        <p className="mt-1 line-clamp-1 font-sans text-base font-medium text-[#1A0DAB] dark:text-[#8AB4F8]">
          {metaTitle || 'Untitled — Purse TIME'}
        </p>
        <p className="mt-1 line-clamp-2 font-sans text-xs leading-relaxed text-ink-2">
          {metaDescription || 'Add a concise description so collectors know what this page offers.'}
        </p>
      </div>

      {ogImage && (
        <div className="flex items-center gap-3 border border-hairline bg-surface p-2">
          <img
            src={ogImage}
            alt="Social share preview"
            className="h-14 w-20 shrink-0 border border-hairline object-cover"
          />
          <div className="min-w-0">
            <p className="font-sans text-[11px] font-medium text-ink-3">Social Share Image</p>
            <p className="truncate font-sans text-xs text-ink-2">{metaTitle || 'Purse TIME'}</p>
          </div>
        </div>
      )}
    </div>
  );
};
