import React from 'react';
import { useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { ROUTE_SEO_MAP } from '../config/routesSeo';
import ContactSection from '../components/public/ContactSection';

const SEO = ROUTE_SEO_MAP['/contact'];

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const initialInterest = searchParams.get('interest') || '';

  return (
    <>
      <Seo title={SEO.title} description={SEO.description} canonicalPath="/contact" />
      <ContactSection mode="full" headingLevel="h1" initialInterest={initialInterest} />
    </>
  );
}
