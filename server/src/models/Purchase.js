const mongoose = require('mongoose');

/**
 * PurchaseItem – sub-document
 * One line in a purchase invoice (one product, N rolls).
 */
const purchaseItemSchema = new mongoose.Schema(
  {
    product: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Product',
      required: [true, 'Product reference is required for each purchase item'],
    },

    // Number of physical rolls received in this line item.
    rollCount: {
      type    : Number,
      required: [true, 'Roll count is required'],
      min     : [1, 'Roll count must be at least 1'],
    },

    // Nominal length of each roll in metres (may differ from product standard).
    lengthPerRoll: {
      type    : Number,
      required: [true, 'Length per roll is required'],
      min     : [0.01, 'Length per roll must be greater than 0'],
    },

    // Price paid for each roll in this purchase.
    pricePerRoll: {
      type    : Number,
      required: [true, 'Price per roll is required'],
      min     : [0, 'Price per roll cannot be negative'],
    },
  },
  { _id: false }   // items are always embedded; no standalone _id needed
);

/**
 * Purchase
 * Represents a single vendor invoice / goods-receipt.
 * Creating a Purchase should trigger Roll documents to be created
 * (handled in the service / route layer, not in the model).
 */
const purchaseSchema = new mongoose.Schema(
  {
    vendor: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Vendor',
      required: [true, 'Vendor is required'],
    },

    invoiceNumber: {
      type : String,
      trim : true,
    },

    purchaseDate: {
      type    : Date,
      required: [true, 'Purchase date is required'],
      default : Date.now,
    },

    // One entry per product line on the invoice.
    items: {
      type    : [purchaseItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message  : 'A purchase must have at least one item',
      },
    },

    // Computed total; kept here for quick reporting without aggregation.
    totalAmount: {
      type   : Number,
      default: 0,
      min    : [0, 'Total amount cannot be negative'],
    },

    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// ── Pre-save: auto-calculate totalAmount ──────────────────────────
purchaseSchema.pre('save', function (next) {
  this.totalAmount = this.items.reduce(
    (sum, item) => sum + item.pricePerRoll * item.rollCount,
    0
  );
  next();
});

module.exports = mongoose.model('Purchase', purchaseSchema);
