import React from 'react';
import Seo from '../components/Seo';
import { ROUTE_SEO_MAP } from '../config/routesSeo';
import ProductsSection from '../components/public/ProductsSection';

const SEO = ROUTE_SEO_MAP['/products'];

export default function ProductsPage() {
  return (
    <>
      <Seo title={SEO.title} description={SEO.description} canonicalPath="/products" />
      <ProductsSection mode="full" headingLevel="h1" />
    </>
  );
}
