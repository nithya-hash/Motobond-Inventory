/**
 * Canonical route SEO metadata for public pages.
 * Consumed both by React <Seo> components and the post-build static head injector.
 */
export const PUBLIC_ROUTES_SEO = [
  {
    path: '/',
    navLabel: 'Home',
    title: 'Automotive Adhesive Tape Solutions',
    description:
      'Motobond Industries supplies precision automotive adhesive tapes, custom-cut rolls, and converting solutions to Tier 1 and Tier 2 automotive suppliers.',
    changefreq: 'weekly',
    priority: '1.0',
  },
  {
    path: '/products',
    navLabel: 'Products',
    title: 'Automotive Tape Categories & Products',
    description:
      'Explore 12 automotive adhesive tape categories from Motobond Industries, including foam, acrylic, masking, PET film, foil, reflective, Kapton, and harness tapes.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  {
    path: '/industries',
    navLabel: 'Industries',
    title: 'Industries & Automotive Applications',
    description:
      'Adhesive tape solutions for Tier 1 and Tier 2 automotive suppliers, OEM branding and badging, aftermarket stickering, wiring harnesses, and interior trim.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    path: '/capabilities',
    navLabel: 'Capabilities',
    title: 'Supply & Roll Converting Capabilities',
    description:
      'Bulk roll supply, custom length cutting, multi-width availability, roll-level traceability, and multi-vendor sourcing from Motobond Industries.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    path: '/contact',
    navLabel: 'Contact',
    title: 'Contact & Request a Quote',
    description:
      'Contact Motobond Industries for automotive adhesive tape samples, bulk roll quotes, and custom length cutting enquiries.',
    changefreq: 'monthly',
    priority: '0.8',
  },
];

export const ROUTE_SEO_MAP = Object.fromEntries(
  PUBLIC_ROUTES_SEO.map((route) => [route.path, route])
);
