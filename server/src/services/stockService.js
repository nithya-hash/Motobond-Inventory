const mongoose    = require('mongoose');
const Counter     = require('../models/Counter');
const Product     = require('../models/Product');
const Vendor      = require('../models/Vendor');
const Purchase    = require('../models/Purchase');
const Roll        = require('../models/Roll');
const Transaction = require('../models/Transaction');
const { appError, round2 } = require('../middleware/helpers');

// Precision for pricePerMetre (4 decimals).  Final values shown to users
// (inventory value on the dashboard) are still rounded to 2 decimals there.
function round4(n) {
  return Math.round(n * 10000) / 10000;
}

// ─────────────────────────────────────────────────────────────────
// receiveStock
// Creates one Purchase + N Roll documents + N "receipt" Transactions.
// All Roll documents and their Transactions are built in memory first,
// then written with insertMany (two round-trips instead of 2×N).
// Roll IDs for the whole batch are reserved in ONE atomic $inc.
// No MongoDB multi-doc transactions (Atlas free tier is standalone).
// ─────────────────────────────────────────────────────────────────
async function receiveStock({ vendorId, invoiceNumber, purchaseDate, notes, items }) {
  // 1. Validate vendor.
  const vendor = await Vendor.findById(vendorId);
  if (!vendor)          throw appError('Vendor not found', 404);
  if (!vendor.isActive) throw appError('Vendor is inactive', 409);

  // 2. Validate products and resolve pricePerRoll defaults.
  const resolvedItems = [];
  for (const item of items) {
    const product = await Product.findById(item.productId);
    if (!product)          throw appError(`Product ${item.productId} not found`, 404);
    if (!product.isActive) throw appError(`Product "${product.name}" is inactive`, 409);

    // Default: purchasePrice (per metre) × lengthPerRoll.
    const pricePerRoll = item.pricePerRoll != null
      ? round2(item.pricePerRoll)
      : round2((product.purchasePrice || 0) * item.lengthPerRoll);

    resolvedItems.push({ ...item, product, pricePerRoll });
  }

  // 3. Create the Purchase document – let errors propagate directly
  //    (Zod/Mongoose validation errors become 400/400, not 500).
  const totalAmount = round2(
    resolvedItems.reduce((s, i) => s + i.pricePerRoll * i.rollCount, 0)
  );
  const purchase = await Purchase.create({
    vendor       : vendorId,
    invoiceNumber,
    purchaseDate : purchaseDate || new Date(),
    notes,
    totalAmount,
    items: resolvedItems.map(i => ({
      product      : i.product._id,
      rollCount    : i.rollCount,
      lengthPerRoll: i.lengthPerRoll,
      pricePerRoll : i.pricePerRoll,
    })),
  });

  // 4. Reserve a contiguous block of roll IDs in ONE atomic increment.
  const totalRolls = resolvedItems.reduce((s, i) => s + i.rollCount, 0);
  let counter;
  try {
    counter = await Counter.findOneAndUpdate(
      { _id: 'rollId' },
      { $inc: { seq: totalRolls } },
      { new: true, upsert: true }
    );
  } catch (err) {
    await Purchase.findByIdAndDelete(purchase._id);
    throw err;
  }

  // First reserved seq = counter.seq - totalRolls + 1.
  let seq = counter.seq - totalRolls;

  // 5. Build Roll and Transaction documents in memory, then insertMany.
  const rollDocs = [];
  const txnDocs  = [];
  const pDate    = purchaseDate || new Date();

  for (const item of resolvedItems) {
    // 4-decimal precision so dashboard value = Σ(remaining × pricePerMetre) is accurate.
    const pricePerMetre = item.lengthPerRoll > 0
      ? round4(item.pricePerRoll / item.lengthPerRoll)
      : 0;

    for (let r = 0; r < item.rollCount; r++) {
      seq++;
      const rollId = `R-${String(seq).padStart(6, '0')}`;
      const rollOid = new mongoose.Types.ObjectId();

      rollDocs.push({
        _id            : rollOid,
        rollId,
        product        : item.product._id,
        vendor         : vendorId,
        purchase       : purchase._id,
        originalLength : round2(item.lengthPerRoll),
        remainingLength: round2(item.lengthPerRoll),
        pricePerMetre,
        status         : 'available',
        purchaseDate   : pDate,
        batchNo        : item.batchNo,
      });

      txnDocs.push({
        type          : 'receipt',
        product       : item.product._id,
        roll          : rollOid,
        vendor        : vendorId,
        quantityMetres: round2(item.lengthPerRoll),
        lengthBefore  : 0,
        lengthAfter   : round2(item.lengthPerRoll),
        notes         : `Stock received – Invoice ${invoiceNumber || 'N/A'}`,
      });
    }
  }

  let insertedRolls;
  try {
    insertedRolls = await Roll.insertMany(rollDocs, { ordered: true });
    await Transaction.insertMany(txnDocs, { ordered: true });
  } catch (err) {
    // Best-effort cleanup: remove any rolls and transactions that were written.
    const rollOids = rollDocs.map(d => d._id);
    await Roll.deleteMany({ _id: { $in: rollOids } });
    await Transaction.deleteMany({ roll: { $in: rollOids } });
    await Purchase.findByIdAndDelete(purchase._id);
    // Surface validation errors as 400, not 500.
    if (err.name === 'ValidationError' || err.name === 'BulkWriteError') {
      throw appError(err.message, 400);
    }
    throw appError(`Failed while creating rolls: ${err.message}`, 500);
  }

  return { purchase, rolls: insertedRolls };
}

// ─────────────────────────────────────────────────────────────────
// cutRoll
// One atomic pipeline update (subtract + floor to 2 decimals + flip
// status to depleted when remaining hits 0).  No read before write.
// ─────────────────────────────────────────────────────────────────
async function cutRoll({ rollId, lengthMetres, notes }) {
  const cut = round2(lengthMetres);
  if (!Number.isFinite(cut) || cut < 0.01) {
    throw appError('Cut length must be at least 0.01 m', 400);
  }

  const updated = await Roll.findOneAndUpdate(
    { rollId, status: 'available', remainingLength: { $gte: cut } },
    [
      { $set: { remainingLength: { $round: [{ $subtract: ['$remainingLength', cut] }, 2] } } },
      {
        $set: {
          status: {
            $cond: { if: { $eq: ['$remainingLength', 0] }, then: 'depleted', else: 'available' },
          },
        },
      },
    ],
    { new: true }
  );

  if (!updated) {
    // Second lookup ONLY to pick the right error message.
    const roll = await Roll.findOne({ rollId });
    if (!roll)                    throw appError(`Roll ${rollId} not found`, 404);
    if (roll.status !== 'available') {
      throw appError(`Roll ${rollId} is ${roll.status} and cannot be cut`, 409);
    }
    throw appError(
      `Cannot cut ${cut} m: only ${roll.remainingLength} m remaining on ${rollId}`,
      409
    );
  }

  // Log the cut transaction.
  const lengthBefore = round2(updated.remainingLength + cut);
  let txn;
  try {
    txn = await Transaction.create({
      type          : 'cut',
      product       : updated.product,
      roll          : updated._id,
      vendor        : updated.vendor,
      quantityMetres: cut,
      lengthBefore,
      lengthAfter   : updated.remainingLength,
      notes,
    });
  } catch (err) {
    // Reverse the cut atomically.
    // Only flip status back to "available" if it became "depleted" in this cut;
    // if the roll was already some other state (shouldn't happen, but defensive),
    // leave it alone.
    await Roll.findOneAndUpdate(
      { rollId },
      [
        { $set: { remainingLength: { $round: [{ $add: ['$remainingLength', cut] }, 2] } } },
        {
          $set: {
            status: {
              $cond: { if: { $eq: ['$status', 'depleted'] }, then: 'available', else: '$status' },
            },
          },
        },
      ]
    );
    throw appError('Cut succeeded but transaction log failed; cut has been reversed.', 500);
  }

  return { roll: updated, transaction: txn };
}

// ─────────────────────────────────────────────────────────────────
// adjustRoll
// One findOneAndUpdate with { $ne: "damaged", $gte: len on originalLength }
// so the returned OLD document is the authoritative lengthBefore.
// A second lookup is done only to pick the right error.
// ─────────────────────────────────────────────────────────────────
async function adjustRoll({ rollId, newLength, reason }) {
  const len = round2(newLength);

  const newStatus = len === 0 ? 'depleted' : 'available';

  // new: false → returns the document BEFORE the update (true lengthBefore).
  // The filter also guards: status ≠ damaged, len ≤ originalLength, and len ≠ remainingLength.
  const before = await Roll.findOneAndUpdate(
    {
      rollId,
      status         : { $ne: 'damaged' },
      originalLength : { $gte: len },     // rejects if len > originalLength
      remainingLength: { $ne: len },      // rejects no-op adjustments
    },
    { $set: { remainingLength: len, status: newStatus } },
    { new: false }                        // return PRE-update document
  );

  if (!before) {
    // Second lookup only to identify the error.
    const roll = await Roll.findOne({ rollId });
    if (!roll)                     throw appError(`Roll ${rollId} not found`, 404);
    if (roll.status === 'damaged') throw appError(`Roll ${rollId} is damaged and cannot be adjusted`, 409);
    if (len > roll.originalLength) throw appError(`newLength must be between 0 and ${roll.originalLength}`, 400);
    if (round2(roll.remainingLength) === len) {
      throw appError('New length is the same as the current length; nothing to adjust', 400);
    }
    throw appError(`Roll ${rollId} could not be adjusted; please retry`, 409);
  }

  const lengthBefore = before.remainingLength;
  let txn;
  try {
    txn = await Transaction.create({
      type          : 'adjustment',
      product       : before.product,
      roll          : before._id,
      vendor        : before.vendor,
      quantityMetres: round2(Math.abs(len - lengthBefore)),
      lengthBefore,
      lengthAfter   : len,
      notes         : reason,
    });
  } catch (err) {
    // Restore the original remainingLength and status.
    await Roll.findOneAndUpdate(
      { rollId },
      { $set: { remainingLength: lengthBefore, status: before.status } }
    );
    throw appError('Adjustment succeeded but transaction log failed; adjustment has been reversed.', 500);
  }

  // Return the post-update roll so the caller sees the new state.
  const updated = await Roll.findOne({ rollId }).lean();
  return { roll: updated, transaction: txn };
}

// ─────────────────────────────────────────────────────────────────
// markDamaged
// Sets status to "damaged" on an available roll.
// If the Transaction insert fails, the status is restored.
// ─────────────────────────────────────────────────────────────────
async function markDamaged({ rollId, reason }) {
  const updated = await Roll.findOneAndUpdate(
    { rollId, status: 'available' },
    { $set: { status: 'damaged' } },
    { new: true }
  );

  if (!updated) {
    const roll = await Roll.findOne({ rollId });
    if (!roll)                       throw appError(`Roll ${rollId} not found`, 404);
    if (roll.status !== 'available') throw appError(`Roll ${rollId} is already ${roll.status}`, 409);
    throw appError(`Roll ${rollId} could not be marked as damaged`, 409);
  }

  let txn;
  try {
    txn = await Transaction.create({
      type          : 'damage',
      product       : updated.product,
      roll          : updated._id,
      vendor        : updated.vendor,
      quantityMetres: updated.remainingLength,
      lengthBefore  : updated.remainingLength,
      lengthAfter   : 0,
      notes         : reason,
    });
  } catch (err) {
    // Restore status to available.
    await Roll.findOneAndUpdate({ rollId, status: 'damaged' }, { $set: { status: 'available' } });
    throw appError('Damage logged but transaction insert failed; status has been restored.', 500);
  }

  return { roll: updated, transaction: txn };
}

module.exports = { receiveStock, cutRoll, adjustRoll, markDamaged };
