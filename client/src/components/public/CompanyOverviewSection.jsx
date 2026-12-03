import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Reveal from '../Reveal';

const OVERVIEW_PILLARS = [
  {
    title: 'Who We Are',
    body: 'Motobond Industries is a dedicated B2B supplier and converter of industrial adhesive tapes focused on automotive manufacturing and aftermarket converting.',
  },
  {
    title: 'What We Supply',
    body: 'Bulk production rolls and custom-cut roll lengths across 12 automotive tape families—from structural acrylic and foam bonding to masking, shielding, and wiring harness wraps.',
  },
  {
    title: 'Our Quality Approach',
    body: 'Every incoming batch is sourced from established industrial tape manufacturers, logged by unique Roll ID and width/thickness specification, and slit cleanly to order.',
  },
];

export default function CompanyOverviewSection({ compact = false }) {
  return (
    <section className="mb-pub-section mb-pub-section--subtle" aria-labelledby="overview-heading">
      <div className="container">
        <Reveal>
          <div className="mb-pub-section__head">
            <div>
              <p className="mb-pub-eyebrow">Company Overview</p>
              <h2 id="overview-heading" className="mb-pub-title">
                Built for Tier 1 and Tier 2 automotive production lines.
              </h2>
            </div>
            <p className="mb-pub-lead">
              Automotive branding, trim mounting, paint-shop masking, and electrical harnessing demand
              consistent adhesive performance and dependable roll availability.
            </p>
          </div>
        </Reveal>

        <div className="mb-pub-grid-3">
          {OVERVIEW_PILLARS.map((item, idx) => (
            <Reveal key={item.title} delay={(idx % 6) * 75} className="mb-reveal--fill">
              <article className="mb-pub-card">
                <div className="mb-pub-card__icon" aria-hidden="true">
                  <CheckCircle2 size={20} />
                </div>
                <h3 className="mb-pub-card__title">{item.title}</h3>
                <p className="mb-pub-card__body">{item.body}</p>
              </article>
            </Reveal>
          ))}
        </div>

        {compact && (
          <div className="mb-pub-section__footer">
            <Link to="/capabilities" className="mb-pub-inline-link">
              Review our supply and converting capabilities
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
