import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { Card } from '../components/ui';

export default function LandingPage() {
  return (
    <>
      <Seo
        title="Automotive Adhesive Tape Solutions"
        description="Motobond Industries supplies precision automotive adhesive tapes to Tier 1 and Tier 2 manufacturers."
      />

      <section className="mb-hero">
        <div className="container">
          <p className="mb-hero__eyebrow">Motobond Industries • Tier 1 &amp; Tier 2 Automotive</p>
          <h1 className="mb-hero__title">
            Precision automotive adhesive tapes, tracked down to the metre.
          </h1>
          <p className="mb-hero__lead">
            Industrial bonding, harnessing, masking, and surface protection tapes backed by
            roll-level inventory control.
          </p>
          <div className="mb-hero__actions">
            <Link to="/employee/inventory" className="mb-btn mb-btn--primary mb-btn--lg">
              Open Employee Portal
            </Link>
            <Link to="/admin/dashboard" className="mb-btn mb-btn--hero-outline mb-btn--lg">
              Open Admin Portal
            </Link>
          </div>
        </div>
      </section>

      <section style={{ padding: 'var(--space-16) 0', backgroundColor: 'var(--bg-subtle)' }}>
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 'var(--space-6)',
            }}
          >
            <Card title="200+ Automotive Tape SKUs" id="products">
              <p style={{ color: 'var(--text-secondary)' }}>
                Foam, acrylic, PET film, aluminium foil, Kapton, and harness tapes engineered for
                OEM and Tier 1 assembly lines.
              </p>
            </Card>
            <Card title="Roll-Level Traceability" id="capabilities">
              <p style={{ color: 'var(--text-secondary)' }}>
                Every incoming roll receives a unique Roll ID and tracks exact remaining metres
                after every slitting or cutting job.
              </p>
            </Card>
            <Card title="Direct Portal Access" id="contact">
              <p style={{ color: 'var(--text-secondary)' }}>
                Use the Employee Portal for floor receiving and cutting, or the Admin Portal for
                dashboard KPIs, products, and vendors.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
