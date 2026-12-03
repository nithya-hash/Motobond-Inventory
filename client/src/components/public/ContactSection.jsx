import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { createEnquiry, mapApiErrors } from '../../api';
import { TAPE_CATEGORIES } from '../../config/catalog';
import { SITE_CONFIG } from '../../config/site';
import Reveal from '../Reveal';
import { Button, SelectField, TextArea, TextField } from '../ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INTEREST_OPTIONS = [
  ...TAPE_CATEGORIES.map((c) => ({ value: c.name, label: c.name })),
  { value: 'Multiple / General Enquiry', label: 'Multiple / General Enquiry' },
];

export default function ContactSection({
  mode = 'full',
  headingLevel = 'h2',
  initialInterest = '',
}) {
  const isSummary = mode === 'summary';
  const HeadingTag = headingLevel === 'h1' ? 'h1' : 'h2';

  const [values, setValues] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    interest: initialInterest || '',
    message: '',
    website: '', // hidden honeypot field
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null);

  useEffect(() => {
    if (initialInterest) {
      setValues((prev) => ({ ...prev, interest: initialInterest }));
    }
  }, [initialInterest]);

  const setField = (field) => (e) => {
    const val = e.target.value;
    setValues((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setServerError('');
  };

  const validateClient = () => {
    const next = {};
    if (values.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (values.company.trim().length < 2) {
      next.company = 'Please enter your company name (at least 2 characters).';
    }
    if (!EMAIL_RE.test(values.email.trim())) {
      next.email = 'Please enter a valid business email address.';
    }
    if (values.message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters describing your requirement.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');

    try {
      const { data } = await createEnquiry({
        name: values.name.trim(),
        company: values.company.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        interest: values.interest,
        message: values.message.trim(),
        website: values.website,
      });
      setSubmittedEnquiry(data);
      setValues({
        name: '',
        company: '',
        email: '',
        phone: '',
        interest: '',
        message: '',
        website: '',
      });
      setErrors({});
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
      }
      setServerError(err.message || 'Unable to submit your enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className={`mb-pub-section ${isSummary ? 'mb-pub-section--canvas' : 'mb-pub-section--subtle'}`}
      aria-labelledby="contact-heading"
    >
      <div className="container">
        <div className="mb-pub-contact-grid">
          <Reveal>
            <div className="mb-pub-contact-info">
              <p className="mb-pub-eyebrow">Contact &amp; Enquiries</p>
              <HeadingTag
                id="contact-heading"
                className={headingLevel === 'h1' ? 'mb-pub-page-title' : 'mb-pub-title'}
              >
                Request a tape quote or sample roll.
              </HeadingTag>
              <p className="mb-pub-lead" style={{ marginTop: 'var(--space-4)' }}>
                Tell us the tape category, width, thickness, or roll length your production line
                needs and our team will respond with availability and pricing.
              </p>

              <div className="mb-pub-contact-list">
                <div className="mb-pub-contact-item">
                  <Mail size={18} aria-hidden="true" />
                  <div>
                    <div className="mb-pub-contact-item__label">Email</div>
                    <a href={`mailto:${SITE_CONFIG.contact.email}`}>{SITE_CONFIG.contact.email}</a>
                  </div>
                </div>
                <div className="mb-pub-contact-item">
                  <Phone size={18} aria-hidden="true" />
                  <div>
                    <div className="mb-pub-contact-item__label">Phone</div>
                    <a href={SITE_CONFIG.contact.phoneHref} className="tabular-nums">
                      {SITE_CONFIG.contact.phone}
                    </a>
                  </div>
                </div>
                <div className="mb-pub-contact-item">
                  <MapPin size={18} aria-hidden="true" />
                  <div>
                    <div className="mb-pub-contact-item__label">Address</div>
                    <span>{SITE_CONFIG.contact.address.formatted}</span>
                  </div>
                </div>
                <div className="mb-pub-contact-item">
                  <Clock size={18} aria-hidden="true" />
                  <div>
                    <div className="mb-pub-contact-item__label">Business Hours</div>
                    <span>{SITE_CONFIG.contact.businessHours}</span>
                  </div>
                </div>
              </div>

              {isSummary && (
                <div style={{ marginTop: 'var(--space-6)' }}>
                  <Link to="/contact" className="mb-pub-inline-link">
                    Open full contact page
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </Reveal>

          <Reveal delay={90}>
            <div className="mb-pub-contact-panel">
            {submittedEnquiry ? (
              <div className="mb-pub-success-box" role="status">
                <div className="mb-pub-success-box__icon" aria-hidden="true">
                  <CheckCircle2 size={24} />
                </div>
                <h3 className="mb-pub-card__title">Enquiry received</h3>
                <p className="mb-pub-card__body">
                  Thank you, <strong>{submittedEnquiry.name}</strong>. Your enquiry for{' '}
                  <strong>{submittedEnquiry.company}</strong> has been logged and our sales team
                  will reach out at <strong>{submittedEnquiry.email}</strong>.
                </p>
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <Button
                    variant="secondary"
                    onClick={() => setSubmittedEnquiry(null)}
                  >
                    Send another enquiry
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mb-pub-form">
                <h3 className="mb-pub-card__title" style={{ marginBottom: 'var(--space-2)' }}>
                  Send an enquiry
                </h3>

                {serverError && (
                  <div className="mb-alert mb-alert--danger" role="alert">
                    <span>{serverError}</span>
                  </div>
                )}

                {/* Hidden honeypot field for spam bots */}
                <div className="mb-hp-field" aria-hidden="true">
                  <label htmlFor="enquiry-website">Website</label>
                  <input
                    id="enquiry-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={setField('website')}
                  />
                </div>

                <div className="mb-form-grid--2">
                  <TextField
                    id="enquiry-name"
                    name="name"
                    label="Full Name"
                    required
                    placeholder="e.g. Aarav Deshmukh"
                    value={values.name}
                    onChange={setField('name')}
                    error={errors.name}
                  />
                  <TextField
                    id="enquiry-company"
                    name="company"
                    label="Company Name"
                    required
                    placeholder="e.g. Precision Auto Components Ltd."
                    value={values.company}
                    onChange={setField('company')}
                    error={errors.company}
                  />
                </div>

                <div className="mb-form-grid--2">
                  <TextField
                    id="enquiry-email"
                    name="email"
                    type="email"
                    label="Work Email"
                    required
                    placeholder="name@company.com"
                    value={values.email}
                    onChange={setField('email')}
                    error={errors.email}
                  />
                  <TextField
                    id="enquiry-phone"
                    name="phone"
                    type="tel"
                    label="Phone (Optional)"
                    placeholder="+91 98000 00000"
                    value={values.phone}
                    onChange={setField('phone')}
                    error={errors.phone}
                  />
                </div>

                <SelectField
                  id="enquiry-interest"
                  name="interest"
                  label="Tape Category of Interest (Optional)"
                  placeholder="Select a tape category (optional)"
                  options={INTEREST_OPTIONS}
                  value={values.interest}
                  onChange={setField('interest')}
                  error={errors.interest}
                />

                <TextArea
                  id="enquiry-message"
                  name="message"
                  label="Project / Tape Requirements"
                  required
                  rows={4}
                  placeholder="Share tape widths, thickness, roll lengths, or automotive application details..."
                  value={values.message}
                  onChange={setField('message')}
                  error={errors.message}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button type="submit" size="lg" loading={submitting} disabled={submitting}>
                    Submit Enquiry
                  </Button>
                </div>
              </form>
            )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
