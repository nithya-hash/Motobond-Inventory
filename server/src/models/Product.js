const mongoose = require('mongoose');

/**
 * Product
 * One product type = one kind of adhesive tape (e.g. "3M Double-Sided 24mm").
 * purchasePrice / sellingPrice are PER METRE.
 * minStockLevel is in METRES (total available length across all rolls).
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type    : String,
      required: [true, 'Product name is required'],
      trim    : true,
    },

    // Always stored uppercase; unique across the system.
    sku: {
      type     : String,
      required : [true, 'SKU is required'],
      unique   : true,
      trim     : true,
      uppercase: true,
      match    : [/^[A-Z0-9\-_]+$/, 'SKU may only contain letters, digits, hyphens and underscores'],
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

    width    : { type: Number, min: [0.1, 'Width must be > 0'] },      // mm
    thickness: { type: Number, min: [0.1, 'Thickness must be > 0'] },  // microns
    standardRollLength: { type: Number, min: [1, 'Standard roll length must be ≥ 1 m'] }, // metres

    // Prices are PER METRE (not per roll).
    purchasePrice: { type: Number, min: [0, 'Purchase price cannot be negative'] },
    sellingPrice : { type: Number, min: [0, 'Selling price cannot be negative']  },

    // Low-stock threshold in METRES of total available length.
    minStockLevel: { type: Number, default: 0, min: [0, 'Min stock level cannot be negative'] },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', sku: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ isActive: 1 });

module.exports = mongoose.model('Product', productSchema);
