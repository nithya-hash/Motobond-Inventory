import React from 'react';
import Seo from '../components/Seo';
import { ROUTE_SEO_MAP } from '../config/routesSeo';
import CapabilitiesSection from '../components/public/CapabilitiesSection';
import CompanyOverviewSection from '../components/public/CompanyOverviewSection';

const SEO = ROUTE_SEO_MAP['/capabilities'];

export default function CapabilitiesPage() {
  return (
    <>
      <Seo title={SEO.title} description={SEO.description} canonicalPath="/capabilities" />
      <CapabilitiesSection mode="full" headingLevel="h1" />
      <CompanyOverviewSection />
    </>
  );
}
