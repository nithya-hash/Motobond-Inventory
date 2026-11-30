const mongoose = require('mongoose');

/**
 * Central error handler.
 * Maps known error types to appropriate HTTP status codes and shapes
 * the response as { success: false, message, errors? }.
 *
 * Zod detection uses err.issues (always present on ZodError) rather than
 * instanceof ZodError, to be safe across multiple module instances.
 */
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  // ── Zod validation errors → 400 ──────────────────────────────
  // err.issues is Zod's canonical array; it is never present on other errors.
  if (Array.isArray(err.issues)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors : err.issues.map(e => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  // ── Mongoose validation errors → 400 ─────────────────────────
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => ({
      field  : e.path,
      message: e.message,
    }));
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  // ── Invalid ObjectId → 400 ───────────────────────────────────
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    return res.status(400).json({
      success: false,
      message: `Invalid ID format: ${err.value}`,
    });
  }

  // ── Duplicate key (e.g. duplicate SKU) → 409 ─────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    const value = err.keyValue ? err.keyValue[field] : '';
    return res.status(409).json({
      success: false,
      message: `Duplicate value: ${field} '${value}' already exists`,
    });
  }

  // ── Application-level business-rule errors ────────────────────
  if (err.status) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
    });
  }

  // ── Fallback 500 ─────────────────────────────────────────────
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
};
