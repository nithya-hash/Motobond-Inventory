import React from 'react';
import Seo from '../components/Seo';
import { ROUTE_SEO_MAP } from '../config/routesSeo';
import IndustriesSection from '../components/public/IndustriesSection';

const SEO = ROUTE_SEO_MAP['/industries'];

export default function IndustriesPage() {
  return (
    <>
      <Seo title={SEO.title} description={SEO.description} canonicalPath="/industries" />
      <IndustriesSection mode="full" headingLevel="h1" />
    </>
  );
}
