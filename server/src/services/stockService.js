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

// Cached result for whether this MongoDB connection supports multi-doc transactions.
// null = not yet detected, true = replica set / Atlas / sharded, false = standalone.
let cachedTxSupport = null;
let txSupportPromise = null;

/**
 * Detects on first use (and caches) whether the active Mongoose connection
 * supports multi-document ACID transactions (Atlas, replica set, or sharded
 * cluster) versus a standalone mongod.
 */
async function supportsTransactions() {
  if (cachedTxSupport !== null) return cachedTxSupport;
  if (txSupportPromise) return txSupportPromise;

  txSupportPromise = (async () => {
    try {
      const conn = mongoose.connection;
      if (conn.readyState !== 1) return false;

      // Fast topology check from the MongoDB Node driver (no extra round-trip).
      const topoType = conn.getClient()?.topology?.description?.type;
      if (
        topoType === 'ReplicaSetWithPrimary' ||
        topoType === 'ReplicaSetNoPrimary' ||
        topoType === 'Sharded'
      ) {
        cachedTxSupport = true;
        return true;
      }

      // Probe via `hello` command (also covers directConnection to a single-node RS).
      const info = await conn.db.admin().command({ hello: 1 });
      cachedTxSupport = Boolean(info.setName || info.msg === 'isdbgrid');
      return cachedTxSupport;
    } catch {
      cachedTxSupport = false;
      return false;
    } finally {
      txSupportPromise = null;
    }
  })();

  return txSupportPromise;
}

/**
 * Returns the active atomicity mode: 'transactions' or 'fallback'.
 */
async function getTransactionMode() {
  return (await supportsTransactions()) ? 'transactions' : 'fallback';
}

/**
 * Runs `fn(session)` atomically:
 * - On Atlas / replica set: starts a ClientSession and executes `fn(session)`
 *   inside `session.withTransaction(...)` so roll/purchase/ledger writes commit
 *   or abort together and transient WriteConflicts are retried automatically.
 * - On standalone MongoDB: calls `fn(null)` so callers execute their existing
 *   compensating-reversal fallback logic.
 */
async function runAtomically(fn) {
  if (!(await supportsTransactions())) {
    return fn(null);
  }

  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => fn(session));
  } finally {
    await session.endSession();
  }
}

// ─────────────────────────────────────────────────────────────────
// receiveStock
// Creates one Purchase + N Roll documents + N "receipt" Transactions.
// Roll IDs are reserved OUTSIDE the transaction via one atomic Counter
// $inc so concurrent receipts never serialise on the counter (gaps in
// roll IDs after an aborted receipt are acceptable).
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

  // 3. Reserve a contiguous block of roll IDs OUTSIDE the transaction.
  const totalRolls = resolvedItems.reduce((s, i) => s + i.rollCount, 0);
  const counter = await Counter.findOneAndUpdate(
    { _id: 'rollId' },
    { $inc: { seq: totalRolls } },
    { new: true, upsert: true }
  );

  // First reserved seq = counter.seq - totalRolls + 1.
  let seq = counter.seq - totalRolls;

  // 4. Build Purchase, Roll, and Transaction payloads in memory first.
  const pDate       = purchaseDate || new Date();
  const purchaseId  = new mongoose.Types.ObjectId();
  const totalAmount = round2(
    resolvedItems.reduce((s, i) => s + i.pricePerRoll * i.rollCount, 0)
  );
  const purchasePayload = {
    _id         : purchaseId,
    vendor      : vendorId,
    invoiceNumber,
    purchaseDate: pDate,
    notes,
    totalAmount,
    items: resolvedItems.map(i => ({
      product      : i.product._id,
      rollCount    : i.rollCount,
      lengthPerRoll: i.lengthPerRoll,
      pricePerRoll : i.pricePerRoll,
    })),
  };

  const rollDocs = [];
  const txnDocs  = [];

  for (const item of resolvedItems) {
    // 4-decimal precision so dashboard value = Σ(remaining × pricePerMetre) is accurate.
    const pricePerMetre = item.lengthPerRoll > 0
      ? round4(item.pricePerRoll / item.lengthPerRoll)
      : 0;

    for (let r = 0; r < item.rollCount; r++) {
      seq++;
      const rollId  = `R-${String(seq).padStart(6, '0')}`;
      const rollOid = new mongoose.Types.ObjectId();

      rollDocs.push({
        _id            : rollOid,
        rollId,
        product        : item.product._id,
        vendor         : vendorId,
        purchase       : purchaseId,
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

  // 5. Persist Purchase + Rolls + receipt Transactions atomically.
  try {
    return await runAtomically(async (session) => {
      if (session) {
        const [purchase] = await Purchase.create([purchasePayload], { session });
        const insertedRolls = await Roll.insertMany(
          rollDocs.map(d => ({ ...d })),
          { ordered: true, session }
        );
        await Transaction.insertMany(
          txnDocs.map(d => ({ ...d })),
          { ordered: true, session }
        );
        return { purchase, rolls: insertedRolls };
      }

      // Standalone fallback: compensating deletes if insertMany fails.
      const [purchase] = await Purchase.create([purchasePayload]);
      let insertedRolls;
      try {
        insertedRolls = await Roll.insertMany(rollDocs, { ordered: true });
        await Transaction.insertMany(txnDocs, { ordered: true });
      } catch (err) {
        const rollOids = rollDocs.map(d => d._id);
        await Roll.deleteMany({ _id: { $in: rollOids } });
        await Transaction.deleteMany({ roll: { $in: rollOids } });
        await Purchase.findByIdAndDelete(purchase._id);
        if (err.name === 'ValidationError' || err.name === 'BulkWriteError') {
          throw appError(err.message, 400);
        }
        throw appError(`Failed while creating rolls: ${err.message}`, 500);
      }
      return { purchase, rolls: insertedRolls };
    });
  } catch (err) {
    if (err.status) throw err;
    if (err.name === 'ValidationError' || err.name === 'BulkWriteError') {
      throw appError(err.message, 400);
    }
    throw appError(`Failed while creating rolls: ${err.message}`, 500);
  }
}

// ─────────────────────────────────────────────────────────────────
// cutRoll
// Atomic conditional pipeline update (remainingLength >= cut, status
// flipped to "depleted" at 0) paired with its "cut" Transaction inside
// runAtomically.  On a failed match, error reason is looked up AFTER
// the transaction aborts so parallel losers return accurate 409s.
// ─────────────────────────────────────────────────────────────────
async function cutRoll({ rollId, lengthMetres, notes }) {
  const cut = round2(lengthMetres);
  if (!Number.isFinite(cut) || cut < 0.01) {
    throw appError('Cut length must be at least 0.01 m', 400);
  }

  let result;
  try {
    result = await runAtomically(async (session) => {
      const sessionOpts = session ? { session } : {};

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
        { new: true, ...sessionOpts }
      );

      if (!updated) {
        // Abort cleanly so the caller can inspect committed state after exit.
        if (session) await session.abortTransaction();
        return null;
      }

      const lengthBefore = round2(updated.remainingLength + cut);
      const txnPayload = {
        type          : 'cut',
        product       : updated.product,
        roll          : updated._id,
        vendor        : updated.vendor,
        quantityMetres: cut,
        lengthBefore,
        lengthAfter   : updated.remainingLength,
        notes,
      };

      if (session) {
        // Let errors propagate so withTransaction retries TransientTransactionError
        // or aborts on fatal errors.
        const [txn] = await Transaction.create([txnPayload], { session });
        return { roll: updated, transaction: txn };
      }

      // Standalone fallback: reverse the cut if the ledger insert fails.
      try {
        const [txn] = await Transaction.create([txnPayload]);
        return { roll: updated, transaction: txn };
      } catch (err) {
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
    });
  } catch (err) {
    if (err.status) throw err;
    throw appError('Cut failed while recording transaction; no changes were saved.', 500);
  }

  if (!result) {
    // Lookup AFTER transaction aborts to identify the exact 404 / 409 reason.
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

  return result;
}

// ─────────────────────────────────────────────────────────────────
// adjustRoll
// Atomic conditional update ({ status: { $ne: "damaged" },
// originalLength: { $gte: len }, remainingLength: { $ne: len } }) with
// { new: false } so `before.remainingLength` is the authoritative
// lengthBefore, paired with its "adjustment" Transaction inside
// runAtomically.
// ─────────────────────────────────────────────────────────────────
async function adjustRoll({ rollId, newLength, reason }) {
  const len = round2(newLength);
  const newStatus = len === 0 ? 'depleted' : 'available';

  let result;
  try {
    result = await runAtomically(async (session) => {
      const sessionOpts = session ? { session } : {};

      // new: false → returns the document BEFORE the update (true lengthBefore).
      const before = await Roll.findOneAndUpdate(
        {
          rollId,
          status         : { $ne: 'damaged' },
          originalLength : { $gte: len },
          remainingLength: { $ne: len },
        },
        { $set: { remainingLength: len, status: newStatus } },
        { new: false, ...sessionOpts }
      );

      if (!before) {
        if (session) await session.abortTransaction();
        return null;
      }

      const lengthBefore = before.remainingLength;
      const txnPayload = {
        type          : 'adjustment',
        product       : before.product,
        roll          : before._id,
        vendor        : before.vendor,
        quantityMetres: round2(Math.abs(len - lengthBefore)),
        lengthBefore,
        lengthAfter   : len,
        notes         : reason,
      };

      if (session) {
        const [txn] = await Transaction.create([txnPayload], { session });
        const updated = await Roll.findOne({ rollId }, null, { session }).lean();
        return { roll: updated, transaction: txn };
      }

      // Standalone fallback: restore previous length and status on failure.
      try {
        const [txn] = await Transaction.create([txnPayload]);
        const updated = await Roll.findOne({ rollId }).lean();
        return { roll: updated, transaction: txn };
      } catch (err) {
        await Roll.findOneAndUpdate(
          { rollId },
          { $set: { remainingLength: lengthBefore, status: before.status } }
        );
        throw appError('Adjustment succeeded but transaction log failed; adjustment has been reversed.', 500);
      }
    });
  } catch (err) {
    if (err.status) throw err;
    throw appError('Adjustment failed while recording transaction; no changes were saved.', 500);
  }

  if (!result) {
    // Second lookup AFTER transaction aborts to identify the error.
    const roll = await Roll.findOne({ rollId });
    if (!roll)                     throw appError(`Roll ${rollId} not found`, 404);
    if (roll.status === 'damaged') throw appError(`Roll ${rollId} is damaged and cannot be adjusted`, 409);
    if (len > roll.originalLength) throw appError(`newLength must be between 0 and ${roll.originalLength}`, 400);
    if (round2(roll.remainingLength) === len) {
      throw appError('New length is the same as the current length; nothing to adjust', 400);
    }
    throw appError(`Roll ${rollId} could not be adjusted; please retry`, 409);
  }

  return result;
}

// ─────────────────────────────────────────────────────────────────
// markDamaged
// Sets status to "damaged" on an available roll and writes its "damage"
// Transaction inside runAtomically.
// ─────────────────────────────────────────────────────────────────
async function markDamaged({ rollId, reason }) {
  let result;
  try {
    result = await runAtomically(async (session) => {
      const sessionOpts = session ? { session } : {};

      const updated = await Roll.findOneAndUpdate(
        { rollId, status: 'available' },
        { $set: { status: 'damaged' } },
        { new: true, ...sessionOpts }
      );

      if (!updated) {
        if (session) await session.abortTransaction();
        return null;
      }

      const txnPayload = {
        type          : 'damage',
        product       : updated.product,
        roll          : updated._id,
        vendor        : updated.vendor,
        quantityMetres: updated.remainingLength,
        lengthBefore  : updated.remainingLength,
        lengthAfter   : updated.remainingLength,
        notes         : reason,
      };

      if (session) {
        const [txn] = await Transaction.create([txnPayload], { session });
        return { roll: updated, transaction: txn };
      }

      // Standalone fallback: restore status to available on failure.
      try {
        const [txn] = await Transaction.create([txnPayload]);
        return { roll: updated, transaction: txn };
      } catch (err) {
        await Roll.findOneAndUpdate(
          { rollId, status: 'damaged' },
          { $set: { status: 'available' } }
        );
        throw appError('Damage logged but transaction insert failed; status has been restored.', 500);
      }
    });
  } catch (err) {
    if (err.status) throw err;
    throw appError('Damage operation failed while recording transaction; no changes were saved.', 500);
  }

  if (!result) {
    const roll = await Roll.findOne({ rollId });
    if (!roll)                       throw appError(`Roll ${rollId} not found`, 404);
    if (roll.status !== 'available') throw appError(`Roll ${rollId} is already ${roll.status}`, 409);
    throw appError(`Roll ${rollId} could not be marked as damaged`, 409);
  }

  return result;
}

module.exports = {
  runAtomically,
  getTransactionMode,
  receiveStock,
  cutRoll,
  adjustRoll,
  markDamaged,
};
