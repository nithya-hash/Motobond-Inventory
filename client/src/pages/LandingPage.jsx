import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Seo from '../components/Seo';
import { ROUTE_SEO_MAP } from '../config/routesSeo';
import { SITE_CONFIG } from '../config/site';
import { HeroRollIllustration } from '../components/public/TapeIllustration';

const CompanyOverviewSection = lazy(() => import('../components/public/CompanyOverviewSection'));
const ProductsSection = lazy(() => import('../components/public/ProductsSection'));
const IndustriesSection = lazy(() => import('../components/public/IndustriesSection'));
const CapabilitiesSection = lazy(() => import('../components/public/CapabilitiesSection'));
const ContactSection = lazy(() => import('../components/public/ContactSection'));

const HOME_SEO = ROUTE_SEO_MAP['/'];

const HERO_JUMP_CARDS = [
  {
    label: '01 · Portfolio',
    title: '12 Tape Categories',
    desc: 'Foam, acrylic, masking, foil, Kapton, and harness tapes.',
    to: '/products',
  },
  {
    label: '02 · Applications',
    title: 'Industries Served',
    desc: 'Tier 1 & Tier 2 suppliers, OEM badging, and wiring looms.',
    to: '/industries',
  },
  {
    label: '03 · Converting',
    title: 'Slitting & Capabilities',
    desc: 'Bulk rolls, custom length cutting, and batch traceability.',
    to: '/capabilities',
  },
  {
    label: '04 · Quotations',
    title: 'Request a Quote',
    desc: 'Share widths, thicknesses, and roll lengths for pricing.',
    to: '/contact',
  },
];

function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.companyName,
    url: SITE_CONFIG.siteUrl,
    description: SITE_CONFIG.description,
    logo: `${SITE_CONFIG.siteUrl}${SITE_CONFIG.ogImagePath}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE_CONFIG.contact.address.street,
      addressLocality: SITE_CONFIG.contact.address.city,
      addressRegion: SITE_CONFIG.contact.address.state,
      postalCode: SITE_CONFIG.contact.address.postalCode,
      addressCountry: SITE_CONFIG.contact.address.country,
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: SITE_CONFIG.contact.phone,
        email: SITE_CONFIG.contact.email,
        contactType: 'sales',
        areaServed: 'IN',
        availableLanguage: ['English'],
      },
    ],
    sameAs: SITE_CONFIG.socialLinks.map((item) => item.href),
  };
}

export default function LandingPage() {
  return (
    <>
      <Seo
        title={HOME_SEO.title}
        description={HOME_SEO.description}
        canonicalPath="/"
        jsonLd={buildOrganizationJsonLd()}
      />

      <section className="mb-hero">
        <div className="container">
          <div className="mb-hero__grid">
            <div className="mb-hero__content">
              <p className="mb-hero__eyebrow">
                Precision Automotive Adhesive &amp; Converting Systems
              </p>
              <h1 className="mb-hero__title">
                Automotive adhesive tapes engineered for OEM branding, trim, and harness lines.
              </h1>
              <p className="mb-hero__lead">
                Bulk roll supply and custom-cut roll lengths for Tier 1 and Tier 2 automotive
                suppliers—supporting emblem mounting, paint-shop masking, thermal shielding, and
                wiring harness assemblies.
              </p>
              <div className="mb-hero__actions">
                <Link to="/contact" className="mb-btn mb-btn--primary mb-btn--lg">
                  Request a quote
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/products" className="mb-btn mb-btn--hero-outline mb-btn--lg">
                  Explore tapes
                </Link>
              </div>
            </div>

            <HeroRollIllustration />
          </div>

          <div className="mb-hero-strip" aria-label="Quick navigation highlights">
            {HERO_JUMP_CARDS.map((card) => (
              <Link key={card.to} to={card.to} className="mb-hero-strip__card">
                <span className="mb-hero-strip__label">{card.label}</span>
                <span className="mb-hero-strip__title">{card.title}</span>
                <span className="mb-hero-strip__desc">{card.desc}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div
            className="mb-pub-section mb-pub-section--subtle mb-section-placeholder--overview"
            aria-hidden="true"
          />
        }
      >
        <CompanyOverviewSection compact />
      </Suspense>

      <Suspense
        fallback={
          <div
            className="mb-pub-section mb-pub-section--canvas mb-section-placeholder--products"
            aria-hidden="true"
          />
        }
      >
        <ProductsSection mode="summary" headingLevel="h2" />
      </Suspense>

      <Suspense
        fallback={
          <div
            className="mb-pub-section mb-pub-section--ink mb-section-placeholder--industries"
            aria-hidden="true"
          />
        }
      >
        <IndustriesSection mode="summary" headingLevel="h2" />
      </Suspense>

      <Suspense
        fallback={
          <div
            className="mb-pub-section mb-pub-section--subtle mb-section-placeholder--capabilities"
            aria-hidden="true"
          />
        }
      >
        <CapabilitiesSection mode="summary" headingLevel="h2" />
      </Suspense>

      <Suspense
        fallback={
          <div
            className="mb-pub-section mb-pub-section--canvas mb-section-placeholder--contact"
            aria-hidden="true"
          />
        }
      >
        <ContactSection mode="summary" headingLevel="h2" />
      </Suspense>
    </>
  );
}
