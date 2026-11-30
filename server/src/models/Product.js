const mongoose = require('mongoose');

/**
 * Product
 * Represents a type of adhesive tape (e.g. "3M Double-Sided 24mm").
 * Individual physical rolls reference this model.
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type    : String,
      required: [true, 'Product name is required'],
      trim    : true,
    },

    // SKU is stored uppercase and must be unique across the system.
    sku: {
      type    : String,
      required: [true, 'SKU is required'],
      unique  : true,
      trim    : true,
      uppercase: true,
      match   : [/^[A-Z0-9\-_]+$/, 'SKU may only contain letters, digits, hyphens and underscores'],
    },

    category: {
      type    : String,
      required: [true, 'Category is required'],
      trim    : true,
    },

    brand: {
      type    : String,
      required: [true, 'Brand / manufacturer is required'],
      trim    : true,
    },

    // Physical tape dimensions
    width: {
      type   : Number,
      min    : [0.1, 'Width must be greater than 0'],
      comment: 'Tape width in millimetres',
    },

    thickness: {
      type   : Number,
      min    : [0.1, 'Thickness must be greater than 0'],
      comment: 'Tape thickness in microns',
    },

    // The standard / nominal roll length used when creating new rolls.
    standardRollLength: {
      type   : Number,
      min    : [1, 'Standard roll length must be at least 1 metre'],
      comment: 'Standard roll length in metres',
    },

    purchasePrice: {
      type   : Number,
      min    : [0, 'Purchase price cannot be negative'],
      comment: 'Price paid per roll (in local currency)',
    },

    sellingPrice: {
      type   : Number,
      min    : [0, 'Selling price cannot be negative'],
      comment: 'Selling price per roll (in local currency)',
    },

    // Alert threshold – admin is notified when available rolls fall below this.
    minStockLevel: {
      type   : Number,
      default: 0,
      min    : [0, 'Minimum stock level cannot be negative'],
      comment: 'Number of rolls below which a low-stock alert is triggered',
    },

    isActive: {
      type   : Boolean,
      default: true,
      comment: 'Deactivated products are hidden from employee views',
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────
// Full-text search on name and SKU (used by employee inventory view).
productSchema.index({ name: 'text', sku: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ isActive: 1 });

module.exports = mongoose.model('Product', productSchema);
