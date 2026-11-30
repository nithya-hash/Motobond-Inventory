const mongoose = require('mongoose');
const Counter  = require('./Counter');

/**
 * Roll
 * Represents a single physical tape roll in the warehouse.
 * Each Roll tracks its own remaining length so employees can record
 * cuts without losing history of previous cuts on the same roll.
 *
 * Damaged and depleted rolls are retained in the database with their
 * respective status values and are excluded from available-stock
 * queries via the { status: 'available' } filter.
 */
const rollSchema = new mongoose.Schema(
  {
    // Human-readable identifier, e.g. "R-000001".
    // Auto-generated via the Counter collection before save.
    rollId: {
      type    : String,
      unique  : true,
      trim    : true,
      comment : 'Auto-generated in format R-XXXXXX',
    },

    product: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Product',
      required: [true, 'Product reference is required'],
    },

    vendor: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Vendor',
      required: [true, 'Vendor reference is required'],
    },

    purchase: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'Purchase',
      required: [true, 'Purchase reference is required'],
    },

    // Length in metres at the time the roll was received.
    originalLength: {
      type    : Number,
      required: [true, 'Original length is required'],
      min     : [0.01, 'Original length must be greater than 0'],
    },

    // Decremented after each cut; must stay within [0, originalLength].
    remainingLength: {
      type    : Number,
      required: [true, 'Remaining length is required'],
      min     : [0, 'Remaining length cannot be negative'],
      validate: {
        validator(v) {
          return v <= this.originalLength;
        },
        message: 'Remaining length cannot exceed original length',
      },
    },

    // Derived field: cost per metre, persisted for quick reporting.
    // = pricePerRoll / originalLength (set when the roll is created).
    pricePerMetre: {
      type   : Number,
      min    : [0, 'Price per metre cannot be negative'],
    },

    status: {
      type    : String,
      enum    : {
        values : ['available', 'depleted', 'damaged'],
        message: 'Status must be one of: available, depleted, damaged',
      },
      default : 'available',
    },

    purchaseDate: {
      type   : Date,
      default: Date.now,
    },

    // Optional batch / lot number from the vendor invoice.
    batchNo: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────
// Most common query: "give me available rolls for product X".
rollSchema.index({ product: 1, status: 1 });

// ── Pre-validate: auto-generate rollId ───────────────────────────
rollSchema.pre('validate', async function (next) {
  if (this.isNew && !this.rollId) {
    try {
      const counter = await Counter.findByIdAndUpdate(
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

// ── Pre-save: auto-mark depleted rolls ───────────────────────────
rollSchema.pre('save', function (next) {
  if (this.remainingLength === 0 && this.status === 'available') {
    this.status = 'depleted';
  }
  next();
});

module.exports = mongoose.model('Roll', rollSchema);
