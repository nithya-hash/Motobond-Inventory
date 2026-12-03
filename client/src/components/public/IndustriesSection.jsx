import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Car, Factory, Layers, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { INDUSTRIES_LIST } from '../../config/catalog';
import Reveal from '../Reveal';

const INDUSTRY_ICONS = {
  'tier-1-suppliers': Factory,
  'tier-2-suppliers': Layers,
  'oem-branding': ShieldCheck,
  'aftermarket-stickering': Sparkles,
  'wiring-harness': Zap,
  'interior-trim': Car,
};

export default function IndustriesSection({ mode = 'full', headingLevel = 'h2' }) {
  const isSummary = mode === 'summary';
  const HeadingTag = headingLevel === 'h1' ? 'h1' : 'h2';

  return (
    <section
      id="industries"
      className={`mb-pub-section ${isSummary ? 'mb-pub-section--ink' : 'mb-pub-section--subtle'}`}
      aria-labelledby="industries-heading"
    >
      <div className="container">
        <Reveal>
          <div className="mb-pub-section__head">
            <div>
              <p className={`mb-pub-eyebrow ${isSummary ? 'mb-pub-eyebrow--on-ink' : ''}`}>
                Industries &amp; Applications
              </p>
              <HeadingTag
                id="industries-heading"
                className={`${headingLevel === 'h1' ? 'mb-pub-page-title' : 'mb-pub-title'} ${
                  isSummary ? 'mb-pub-title--on-ink' : ''
                }`.trim()}
              >
                Trusted across automotive supply tiers.
              </HeadingTag>
            </div>
            <p className={`mb-pub-lead ${isSummary ? 'mb-pub-lead--on-ink' : ''}`}>
              From direct Tier 1 exterior trim assembly to aftermarket fleet stickering and wiring
              harness workshops, our tapes support high-precision bonding and protection.
            </p>
          </div>
        </Reveal>

        <div className="mb-pub-grid-3">
          {INDUSTRIES_LIST.map((ind, idx) => {
            const Icon = INDUSTRY_ICONS[ind.id] || Factory;
            return (
              <Reveal key={ind.id} delay={(idx % 6) * 75} className="mb-reveal--fill">
                <article
                  className={`mb-pub-card ${isSummary ? 'mb-pub-card--on-ink' : ''}`}
                >
                  <div
                    className={`mb-pub-card__icon ${isSummary ? 'mb-pub-card__icon--on-ink' : ''}`}
                    aria-hidden="true"
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className={`mb-pub-card__title ${isSummary ? 'mb-pub-card__title--on-ink' : ''}`}>
                    {ind.title}
                  </h3>
                  <p className={`mb-pub-card__body ${isSummary ? 'mb-pub-card__body--on-ink' : ''}`}>
                    {ind.summary}
                  </p>
                  {!isSummary && (
                    <ul className="mb-pub-list">
                      {ind.applications.map((app) => (
                        <li key={app}>{app}</li>
                      ))}
                    </ul>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>

        {isSummary ? (
          <div className="mb-pub-section__footer">
            <Link to="/industries" className="mb-btn mb-btn--hero-outline">
              Explore automotive applications
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mb-pub-section__footer">
            <Link to="/contact" className="mb-btn mb-btn--primary">
              Discuss your application requirements
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
