const mongoose = require('mongoose');

/**
 * Counter
 * Simple auto-increment collection used to generate human-readable
 * roll IDs in the format "R-000123".
 *
 * Usage (from Roll pre-save or service layer):
 *   const counter = await Counter.findByIdAndUpdate(
 *     { _id: 'rollId' },
 *     { $inc: { seq: 1 } },
 *     { new: true, upsert: true }
 *   );
 *   const rollId = `R-${String(counter.seq).padStart(6, '0')}`;
 */
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. 'rollId'
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model('Counter', counterSchema);
