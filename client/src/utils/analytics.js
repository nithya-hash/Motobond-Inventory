import { GA_MEASUREMENT_ID } from '../config/site';

let initialized = false;

/**
 * Loads Google Analytics (GA4) asynchronously only when VITE_GA_ID is configured.
 * Safe no-op in development or when no measurement ID is provided.
 */
export function initAnalytics() {
  if (initialized || typeof window === 'undefined' || !GA_MEASUREMENT_ID) {
    return;
  }
  initialized = true;

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);

  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID);
}
