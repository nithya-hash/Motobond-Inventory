import React from 'react';

/**
 * Original geometric SVG illustration of an automotive adhesive tape roll cross-section
 * and peeled carrier web. Pure inline SVG — zero raster weight and zero layout shift.
 */
export function HeroRollIllustration() {
  return (
    <div className="mb-hero-visual" aria-hidden="true">
      <svg
        width="440"
        height="360"
        viewBox="0 0 440 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-hero-visual__svg"
      >
        {/* Subtle calibration lines */}
        <rect
          x="16"
          y="16"
          width="408"
          height="328"
          rx="16"
          fill="rgba(255, 255, 255, 0.03)"
          stroke="rgba(255, 255, 255, 0.12)"
        />
        <line x1="16" y1="180" x2="424" y2="180" stroke="rgba(255,255,255,0.07)" strokeDasharray="4 6" />
        <line x1="196" y1="16" x2="196" y2="344" stroke="rgba(255,255,255,0.07)" strokeDasharray="4 6" />

        {/* Outer calibration ring */}
        <circle
          cx="196"
          cy="180"
          r="134"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />

        {/* Wound adhesive roll layers */}
        <circle cx="196" cy="180" r="112" fill="#132642" stroke="#0052CC" strokeWidth="16" />
        <circle cx="196" cy="180" r="88" stroke="rgba(255,255,255,0.22)" strokeWidth="10" />
        <circle cx="196" cy="180" r="66" stroke="rgba(0, 82, 204, 0.55)" strokeWidth="8" />
        <circle cx="196" cy="180" r="44" fill="#0B192E" stroke="#FFFFFF" strokeWidth="3.5" />
        <circle cx="196" cy="180" r="16" fill="#0052CC" />

        {/* Unwound tape strip & liner peel */}
        <path
          d="M196 68 H358 C374 68 386 80 386 96 V228"
          stroke="#0052CC"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M274 68 H358 C374 68 386 80 386 96 V186"
          stroke="#93C5FD"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Layer callout card */}
        <g transform="translate(260, 232)">
          <rect
            width="144"
            height="92"
            rx="10"
            fill="#0F223D"
            stroke="rgba(255,255,255,0.18)"
          />
          <rect x="14" y="18" width="44" height="6" rx="3" fill="#0052CC" />
          <rect x="14" y="34" width="112" height="8" rx="4" fill="rgba(255,255,255,0.85)" />
          <rect x="14" y="50" width="90" height="6" rx="3" fill="rgba(203,213,225,0.5)" />
          <rect x="14" y="66" width="68" height="6" rx="3" fill="rgba(147,197,253,0.45)" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Compact geometric tape-roll icon used on category cards (zero external icon assets).
 */
export function TapeCategoryGlyph({ code }) {
  return (
    <span className="mb-cat-glyph" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="13" cy="14" r="9.5" stroke="#0052CC" strokeWidth="3" />
        <circle cx="13" cy="14" r="3.5" fill="#0B192E" />
        <path d="M13 4.5 H25" stroke="#0052CC" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className="mb-cat-glyph__code">{code}</span>
    </span>
  );
}
