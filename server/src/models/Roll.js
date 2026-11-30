const mongoose = require('mongoose');
const Counter  = require('./Counter');

/**
 * Roll – one physical tape roll.
 * - remainingLength changes only via atomic findOneAndUpdate (no pre-save hooks).
 * - Damaged / depleted rolls are NEVER deleted; status filters them out.
 * - pricePerMetre is stored with 4-decimal precision for accurate value totals.
 */
const rollSchema = new mongoose.Schema(
  {
    // Human-readable ID: "R-000001".
    // The pre-validate hook only fires when rollId is NOT already set,
    // so batch inserts (which pre-generate IDs in stockService) skip it safely.
    rollId: { type: String, unique: true, trim: true },

    product : { type: mongoose.Schema.Types.ObjectId, ref: 'Product',  required: [true, 'Product is required']  },
    vendor  : { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor',   required: [true, 'Vendor is required']   },
    purchase: { type: mongoose.Schema.Types.ObjectId, ref: 'Purchase', required: [true, 'Purchase is required'] },

    originalLength : { type: Number, required: [true, 'Original length is required'],  min: [0.01, 'Must be > 0'] },
    remainingLength: {
      type    : Number,
      required: [true, 'Remaining length is required'],
      min     : [0, 'Cannot be negative'],
      validate: {
        validator(v) { return v <= this.originalLength; },
        message: 'Remaining length cannot exceed original length',
      },
    },

    // 4-decimal precision so Σ(remaining × pricePerMetre) is accurate.
    pricePerMetre: { type: Number, min: [0, 'Cannot be negative'], default: 0 },

    status: {
      type   : String,
      enum   : { values: ['available', 'depleted', 'damaged'], message: 'Invalid status' },
      default: 'available',
    },

    purchaseDate: { type: Date, default: Date.now },
    batchNo     : { type: String, trim: true },
  },
  { timestamps: true }
);

rollSchema.index({ product: 1, status: 1 });
// Note: { rollId: 1 } index is implied by unique:true above; no duplicate needed.

// Auto-generate rollId via Counter ONLY when rollId is not already provided.
// stockService pre-generates IDs for batch inserts → this hook is a no-op for them.
rollSchema.pre('validate', async function (next) {
  if (this.isNew && !this.rollId) {
    try {
      const counter = await Counter.findOneAndUpdate(
        { _id: 'rollId' },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      this.rollId = `R-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      return next(err);
    }
  }
  next();
});

module.exports = mongoose.model('Roll', rollSchema);
