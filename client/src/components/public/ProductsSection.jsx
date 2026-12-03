import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { TAPE_CATEGORIES } from '../../config/catalog';
import Reveal from '../Reveal';
import { TapeCategoryGlyph } from './TapeIllustration';

export default function ProductsSection({ mode = 'full', headingLevel = 'h2' }) {
  const [query, setQuery] = useState('');
  const isSummary = mode === 'summary';
  const HeadingTag = headingLevel === 'h1' ? 'h1' : 'h2';

  const visibleCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || isSummary) return TAPE_CATEGORIES;
    return TAPE_CATEGORIES.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.backing.toLowerCase().includes(q) ||
        cat.summary.toLowerCase().includes(q) ||
        cat.uses.some((u) => u.toLowerCase().includes(q))
    );
  }, [query, isSummary]);

  return (
    <section
      id="products"
      className={`mb-pub-section ${isSummary ? 'mb-pub-section--canvas' : 'mb-pub-section--subtle'}`}
      aria-labelledby="products-heading"
    >
      <div className="container">
        <Reveal>
          <div className="mb-pub-section__head">
            <div>
              <p className="mb-pub-eyebrow">Product Portfolio</p>
              <HeadingTag
                id="products-heading"
                className={headingLevel === 'h1' ? 'mb-pub-page-title' : 'mb-pub-title'}
              >
                12 automotive adhesive tape categories.
              </HeadingTag>
            </div>
            <p className="mb-pub-lead">
              Supplied in master rolls and custom-cut lengths for OEM badging, exterior trim,
              paint-line masking, thermal shielding, and wiring harnesses.
            </p>
          </div>
        </Reveal>

        {!isSummary && (
          <div className="mb-pub-filter-wrap">
            <label htmlFor="product-category-filter" className="sr-only">
              Filter tape categories
            </label>
            <input
              id="product-category-filter"
              type="search"
              className="mb-input mb-pub-filter-input"
              placeholder="Filter categories by tape type or automotive use (e.g. emblem, harness, paint)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="mb-pub-filter-count tabular-nums">
              Showing {visibleCategories.length} of {TAPE_CATEGORIES.length} categories
            </span>
          </div>
        )}

        <div className={isSummary ? 'mb-pub-grid-3' : 'mb-pub-grid-2'}>
          {visibleCategories.map((cat, idx) => (
            <Reveal key={cat.id} delay={(idx % 6) * 75} className="mb-reveal--fill">
              <article id={cat.id} className="mb-pub-card mb-pub-card--product">
                <div className="mb-pub-card__top">
                  <TapeCategoryGlyph code={cat.code} />
                  <span className="mb-pub-card__meta">{cat.backing}</span>
                </div>
                <h3 className="mb-pub-card__title">{cat.name}</h3>
                <p className="mb-pub-card__body">{cat.summary}</p>
                <ul className="mb-pub-list">
                  {(isSummary ? cat.uses.slice(0, 2) : cat.uses).map((use) => (
                    <li key={use}>{use}</li>
                  ))}
                </ul>
                {!isSummary && (
                  <div className="mb-pub-card__foot">
                    <Link
                      to={`/contact?interest=${encodeURIComponent(cat.name)}`}
                      className="mb-pub-inline-link"
                    >
                      Request quote for {cat.name}
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </article>
            </Reveal>
          ))}
        </div>

        {!isSummary && visibleCategories.length === 0 && (
          <div className="mb-pub-empty">
            <p>No tape category matches &ldquo;{query}&rdquo;.</p>
            <button
              type="button"
              className="mb-btn mb-btn--secondary mb-btn--sm"
              onClick={() => setQuery('')}
            >
              Show all 12 categories
            </button>
          </div>
        )}

        {isSummary && (
          <div className="mb-pub-section__footer">
            <Link to="/products" className="mb-btn mb-btn--primary">
              Explore all 12 tape categories
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
