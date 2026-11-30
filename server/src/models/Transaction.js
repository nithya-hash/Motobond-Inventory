const mongoose = require('mongoose');

/**
 * Transaction
 * Immutable audit log of every stock movement.
 *
 * Types:
 *  - receipt    : rolls added to inventory from a purchase
 *  - cut        : length removed from a roll for operational use
 *  - adjustment : manual correction by an admin
 *  - damage     : roll (or portion) written off as damaged/unusable
 *
 * Transactions are NEVER deleted; they provide a full audit trail.
 */
const transactionSchema = new mongoose.Schema(
  {
    type: {
      type    : String,
      required: [true, 'Transaction type is required'],
      enum    : {
        values : ['receipt', 'cut', 'adjustment', 'damage'],
        message: 'Type must be one of: receipt, cut, adjustment, damage',
      },
    },

    product: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Product',
      required: [true, 'Product reference is required'],
    },

    roll: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Roll',
      required: [true, 'Roll reference is required'],
    },

    // Optional – relevant for receipts sourced from a specific vendor.
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref : 'Vendor',
    },

    // The number of metres involved in this transaction.
    quantityMetres: {
      type    : Number,
      required: [true, 'Quantity in metres is required'],
      min     : [0.001, 'Quantity must be greater than 0'],
    },

    // Roll remaining length BEFORE this transaction (audit / reconciliation).
    lengthBefore: {
      type    : Number,
      required: [true, 'Length before transaction is required'],
      min     : [0, 'Length before cannot be negative'],
    },

    // Roll remaining length AFTER this transaction.
    lengthAfter: {
      type    : Number,
      required: [true, 'Length after transaction is required'],
      min     : [0, 'Length after cannot be negative'],
    },

    notes: {
      type: String,
      trim: true,
    },
  },
  {
    // createdAt is the canonical timestamp; updatedAt is not meaningful
    // for an immutable audit log but is kept for Mongoose consistency.
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────────
// Stock-history views are ordered newest-first.
transactionSchema.index({ createdAt: -1 });
// Product-level history (admin and employee views).
transactionSchema.index({ product: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
