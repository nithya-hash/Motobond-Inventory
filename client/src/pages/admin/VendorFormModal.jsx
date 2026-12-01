import React, { useEffect, useState } from 'react';
import { createVendor, mapApiErrors, updateVendor } from '../../api';
import { Button, Modal, TextArea, TextField, useToast } from '../../components/ui';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toInitialState(vendor) {
  return {
    name: vendor?.name || '',
    contactPerson: vendor?.contactPerson || '',
    email: vendor?.email || '',
    phone: vendor?.phone || '',
    address: vendor?.address || '',
  };
}

export default function VendorFormModal({ open, onClose, vendor = null, onSaved }) {
  const { addToast } = useToast();
  const [form, setForm] = useState(() => toInitialState(vendor));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(toInitialState(vendor));
    setErrors({});
    setServerError('');
  }, [open, vendor]);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const name = form.name.trim();
    const contactPerson = form.contactPerson.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();

    if (!name) {
      nextErrors.name = 'Vendor name is required.';
    }
    if (email && !EMAIL_REGEX.test(email)) {
      nextErrors.email = 'Please provide a valid email address.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = { name };
    if (contactPerson || vendor) payload.contactPerson = contactPerson;
    if (email) payload.email = email;
    if (phone || vendor) payload.phone = phone;
    if (address || vendor) payload.address = address;

    setSubmitting(true);
    setErrors({});
    setServerError('');

    try {
      if (vendor) {
        await updateVendor(vendor._id, payload);
        addToast({
          title: 'Vendor updated',
          message: `${name} details saved.`,
          variant: 'success',
        });
      } else {
        await createVendor(payload);
        addToast({
          title: 'Vendor added',
          message: `${name} added to suppliers.`,
          variant: 'success',
        });
      }
      onClose?.();
      onSaved?.();
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (Object.keys(mapped).length > 0) setErrors(mapped);
      setServerError(err.message || 'Could not save vendor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose?.()}
      title={vendor ? `Edit Vendor — ${vendor.name}` : 'Add New Vendor'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="admin-vendor-form"
            loading={submitting}
            disabled={submitting}
          >
            {vendor ? 'Save Changes' : 'Create Vendor'}
          </Button>
        </>
      }
    >
      <form id="admin-vendor-form" onSubmit={handleSubmit} noValidate className="mb-stack">
        {serverError && (
          <div className="mb-alert mb-alert--danger" role="alert">
            <span>{serverError}</span>
          </div>
        )}

        <TextField
          id="vf-name"
          label="Vendor Name"
          required
          value={form.name}
          onChange={(e) => setField('name', e.target.value)}
          error={errors.name}
          placeholder="e.g., 3M Automotive India Pvt. Ltd."
        />

        <div className="mb-form-grid--2">
          <TextField
            id="vf-contact"
            label="Contact Person"
            value={form.contactPerson}
            onChange={(e) => setField('contactPerson', e.target.value)}
            error={errors.contactPerson}
            placeholder="e.g., Rajesh Kulkarni"
          />

          <TextField
            id="vf-phone"
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={(e) => setField('phone', e.target.value)}
            error={errors.phone}
            placeholder="e.g., +91 98201 55410"
          />
        </div>

        <TextField
          id="vf-email"
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setField('email', e.target.value)}
          error={errors.email}
          placeholder="e.g., orders@supplier.example.com"
        />

        <TextArea
          id="vf-address"
          label="Address"
          value={form.address}
          onChange={(e) => setField('address', e.target.value)}
          error={errors.address}
          placeholder="Street, industrial estate, city, state, PIN..."
        />
      </form>
    </Modal>
  );
}
