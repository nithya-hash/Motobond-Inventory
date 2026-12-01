// Safe in both Vite (import.meta.env) and Node post-build scripts (process.env).
const viteEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : {};

export const SITE_URL = (
  viteEnv.VITE_SITE_URL ||
  nodeEnv.VITE_SITE_URL ||
  'http://localhost:5173'
).replace(/\/$/, '');

export const GA_MEASUREMENT_ID = (
  viteEnv.VITE_GA_ID ||
  nodeEnv.VITE_GA_ID ||
  ''
).trim();

export const GSC_VERIFICATION = (
  viteEnv.VITE_GSC_VERIFICATION ||
  nodeEnv.VITE_GSC_VERIFICATION ||
  ''
).trim();

/**
 * Central site configuration for Motobond Industries.
 * Contact details below are placeholders intended to be updated by the site owner.
 */
export const SITE_CONFIG = {
  companyName: 'Motobond Industries',
  tagline: 'Precision Automotive Adhesive Tapes & Roll Converting',
  description:
    'Motobond Industries supplies industrial adhesive tape rolls and custom-cut lengths for automotive branding, stickering, trim, and wiring harness assembly across Tier 1 and Tier 2 suppliers.',
  siteUrl: SITE_URL,
  ogImagePath: '/og-image.png',

  // Placeholder contact details — replace with live business details before launch.
  contact: {
    email: 'sales@motobond-industries.example.com',
    phone: '+91 20 0000 0000',
    phoneHref: 'tel:+912000000000',
    businessHours: 'Monday – Saturday, 09:00 – 18:00 IST',
    address: {
      street: 'Plot 00, Industrial Estate Phase II (Placeholder Address)',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411000',
      country: 'IN',
      formatted: 'Plot 00, Industrial Estate Phase II, Pune, Maharashtra 411000, India',
    },
  },

  // Placeholder social links — update with verified company profiles when published.
  socialLinks: [
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/motobond-industries-placeholder',
    },
    {
      label: 'YouTube',
      href: 'https://www.youtube.com/@motobond-industries-placeholder',
    },
  ],
};
