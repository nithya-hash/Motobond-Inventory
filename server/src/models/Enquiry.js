const mongoose = require('mongoose');

/**
 * Enquiry
 * Stores inbound B2B quote and product enquiries from the public website.
 */
const enquirySchema = new mongoose.Schema(
  {
    name: {
      type     : String,
      required : [true, 'Name is required'],
      trim     : true,
      maxlength: [120, 'Name must be at most 120 characters'],
    },

    company: {
      type     : String,
      required : [true, 'Company name is required'],
      trim     : true,
      maxlength: [160, 'Company name must be at most 160 characters'],
    },

    email: {
      type     : String,
      required : [true, 'Email address is required'],
      trim     : true,
      lowercase: true,
      maxlength: [160, 'Email must be at most 160 characters'],
      match    : [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },

    phone: {
      type     : String,
      trim     : true,
      maxlength: [40, 'Phone number must be at most 40 characters'],
    },

    interest: {
      type     : String,
      trim     : true,
      maxlength: [120, 'Tape interest must be at most 120 characters'],
    },

    message: {
      type     : String,
      required : [true, 'Message is required'],
      trim     : true,
      maxlength: [3000, 'Message must be at most 3000 characters'],
    },

    status: {
      type   : String,
      enum   : {
        values : ['new', 'contacted', 'closed'],
        message: 'Status must be new, contacted, or closed',
      },
      default: 'new',
    },
  },
  { timestamps: true }
);

enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
