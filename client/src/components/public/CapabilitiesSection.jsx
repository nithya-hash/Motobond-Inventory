import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  GitBranch,
  QrCode,
  Ruler,
  Scissors,
} from 'lucide-react';
import { CAPABILITIES_LIST } from '../../config/catalog';
import Reveal from '../Reveal';

const CAPABILITY_ICONS = {
  'bulk-roll-supply': Boxes,
  'custom-length-cutting': Scissors,
  'widths-thicknesses': Ruler,
  'roll-traceability': QrCode,
  'reliable-availability': CheckCircle2,
  'multi-vendor-sourcing': GitBranch,
};

export default function CapabilitiesSection({ mode = 'full', headingLevel = 'h2' }) {
  const isSummary = mode === 'summary';
  const HeadingTag = headingLevel === 'h1' ? 'h1' : 'h2';

  return (
    <section
      id="capabilities"
      className={`mb-pub-section ${isSummary ? 'mb-pub-section--subtle' : 'mb-pub-section--canvas'}`}
      aria-labelledby="capabilities-heading"
    >
      <div className="container">
        <Reveal>
          <div className="mb-pub-section__head">
            <div>
              <p className="mb-pub-eyebrow">Converting &amp; Supply</p>
              <HeadingTag
                id="capabilities-heading"
                className={headingLevel === 'h1' ? 'mb-pub-page-title' : 'mb-pub-title'}
              >
                Roll converting and supply built around production schedules.
              </HeadingTag>
            </div>
            <p className="mb-pub-lead">
              Whether your line consumes full master rolls or cut-to-length batches, every roll is
              tracked individually from procurement to dispatch.
            </p>
          </div>
        </Reveal>

        <div className="mb-pub-grid-3">
          {CAPABILITIES_LIST.map((cap, idx) => {
            const Icon = CAPABILITY_ICONS[cap.id] || Boxes;
            return (
              <Reveal key={cap.id} delay={(idx % 6) * 75} className="mb-reveal--fill">
                <article className="mb-pub-card">
                  <div className="mb-pub-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <h3 className="mb-pub-card__title">{cap.title}</h3>
                  <p className="mb-pub-card__body">{cap.summary}</p>
                </article>
              </Reveal>
            );
          })}
        </div>

        {isSummary ? (
          <div className="mb-pub-section__footer">
            <Link to="/capabilities" className="mb-pub-inline-link">
              View full converting &amp; traceability details
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <Reveal>
            <div className="mb-pub-cta-band">
              <div>
                <h2 className="mb-pub-cta-band__title">Need custom roll lengths or multi-width supply?</h2>
                <p className="mb-pub-cta-band__desc">
                  Share your width, thickness, and roll length requirements with our team for a tailored quotation.
                </p>
              </div>
              <Link to="/contact" className="mb-btn mb-btn--primary mb-btn--lg">
                Request a quote
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
