const mongoose = require('mongoose');

/**
 * Vendor
 * Represents a tape supplier (e.g. "3M India Ltd.").
 * Products can be sourced from multiple vendors.
 */
const vendorSchema = new mongoose.Schema(
  {
    name: {
      type    : String,
      required: [true, 'Vendor name is required'],
      trim    : true,
    },

    contactPerson: {
      type: String,
      trim: true,
    },

    email: {
      type  : String,
      trim  : true,
      lowercase: true,
      match : [
        /^(?:|[^\s@]+@[^\s@]+\.[^\s@]+)$/,
        'Please provide a valid email address',
      ],
    },

    phone: {
      type: String,
      trim: true,
    },

    // Free-form address block (city, state, pin, etc.)
    address: {
      type: String,
      trim: true,
    },

    isActive: {
      type   : Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vendor', vendorSchema);
