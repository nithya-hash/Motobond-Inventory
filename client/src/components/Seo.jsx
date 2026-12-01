import React from 'react';
import { Helmet } from 'react-helmet-async';

const SITE_NAME = 'Motobond Industries';

export default function Seo({
  title,
  description = 'Motobond Industries supplies precision automotive adhesive tapes to Tier 1 and Tier 2 manufacturers.',
  canonical,
  noindex = false,
}) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {canonical && <link rel="canonical" href={canonical} />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      {noindex && <meta name="robots" content="noindex" />}
    </Helmet>
  );
}
