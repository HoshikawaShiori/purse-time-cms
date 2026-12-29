import React from 'react';
import { Helmet } from 'react-helmet-async';
import { env } from '../config/env';
import type { SeoMetadata } from '../types/cms';
import { sanitizeUrl } from '../utils/url';

interface SeoHeadProps {
  seo: SeoMetadata;
}

export const SeoHead: React.FC<SeoHeadProps> = ({ seo }) => {
  const canonicalUrl = seo.canonicalPath
    ? `${env.siteUrl}${seo.canonicalPath.startsWith('/') ? seo.canonicalPath : `/${seo.canonicalPath}`}`
    : undefined;
  const ogImage = seo.ogImage ? sanitizeUrl(seo.ogImage, '') : undefined;

  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      {seo.robots && <meta name="robots" content={seo.robots} />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:title" content={seo.ogTitle || seo.title} />
      <meta property="og:description" content={seo.ogDescription || seo.description} />
      <meta property="og:type" content={seo.ogType || 'website'} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {ogImage && <meta property="og:image" content={ogImage} />}

      <meta name="twitter:card" content={seo.twitterCard || 'summary_large_image'} />
      <meta name="twitter:title" content={seo.ogTitle || seo.title} />
      <meta name="twitter:description" content={seo.ogDescription || seo.description} />
      {ogImage && <meta name="twitter:image" content={ogImage} />}

      {seo.jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(seo.jsonLd)
            .replace(/</g, '\\u003c')
            .replace(/>/g, '\\u003e')
            .replace(/&/g, '\\u0026')
            .replace(/\u2028/g, '\\u2028')
            .replace(/\u2029/g, '\\u2029')}
        </script>
      )}
    </Helmet>
  );
};
