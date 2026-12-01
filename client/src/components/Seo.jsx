import React from 'react';
import { Helmet } from 'react-helmet-async';
import { GSC_VERIFICATION, SITE_CONFIG } from '../config/site';

export default function Seo({
  title,
  description = SITE_CONFIG.description,
  canonicalPath,
  canonical,
  ogType = 'website',
  ogImage,
  noindex = false,
  jsonLd,
}) {
  const fullTitle = title ? `${title} | ${SITE_CONFIG.companyName}` : SITE_CONFIG.companyName;
  const resolvedCanonical =
    canonical || (canonicalPath ? `${SITE_CONFIG.siteUrl}${canonicalPath === '/' ? '/' : canonicalPath}` : undefined);
  const resolvedOgImage = ogImage || `${SITE_CONFIG.siteUrl}${SITE_CONFIG.ogImagePath}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}
      {!noindex && GSC_VERIFICATION && (
        <meta name="google-site-verification" content={GSC_VERIFICATION} />
      )}
      {resolvedCanonical && <link rel="canonical" href={resolvedCanonical} />}

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={SITE_CONFIG.companyName} />
      {resolvedCanonical && <meta property="og:url" content={resolvedCanonical} />}
      {!noindex && <meta property="og:image" content={resolvedOgImage} />}
      {!noindex && <meta property="og:image:width" content="1200" />}
      {!noindex && <meta property="og:image:height" content="630" />}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {!noindex && <meta name="twitter:image" content={resolvedOgImage} />}

      {/* Structured Data (JSON-LD) */}
      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
}
