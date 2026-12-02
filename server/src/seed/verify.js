require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const Roll = require('../models/Roll');
const Transaction = require('../models/Transaction');
const Counter = require('../models/Counter');
const Enquiry = require('../models/Enquiry');
const { round2 } = require('../middleware/helpers');

function report(label, passed, detail = '') {
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${label}${detail ? ` — ${detail}` : ''}`);
  return passed;
}

async function verifySeed() {
  console.log(`\nVerifying database "${mongoose.connection.name}"...`);
  let allPassed = true;

  // 1. Products >= 200 and SKUs unique
  const products = await Product.find().lean();
  const skuSet = new Set(products.map(p => p.sku));
  allPassed &= report(
    'Products >= 200 & unique SKUs',
    products.length >= 200 && skuSet.size === products.length,
    `count=${products.length}, uniqueSkus=${skuSet.size}`
  );

  // 2. Roll bounds: 0 <= remainingLength <= originalLength
  const rolls = await Roll.find().lean();
  const badBounds = rolls.filter(
    r => r.remainingLength < 0 || r.remainingLength > r.originalLength
  );
  allPassed &= report(
    'Roll remainingLength within [0, originalLength]',
    badBounds.length === 0,
    `checked=${rolls.length}, violations=${badBounds.length}`
  );

  // 3. Reconcile every roll: originalLength - sum(cuts) +/- adjustments = remainingLength
  //    (damage entries record lengthBefore === lengthAfter, i.e. no change to physical length)
  const txns = await Transaction.find().lean();
  const txnByRoll = new Map();
  for (const t of txns) {
    const key = t.roll.toString();
    if (!txnByRoll.has(key)) txnByRoll.set(key, []);
    txnByRoll.get(key).push(t);
  }

  let reconcileFailures = 0;
  for (const r of rolls) {
    const rTxns = txnByRoll.get(r._id.toString()) || [];
    let cutSum = 0;
    let adjDelta = 0;
    for (const t of rTxns) {
      if (t.type === 'cut') cutSum += t.quantityMetres;
      else if (t.type === 'adjustment') adjDelta += (t.lengthAfter - t.lengthBefore);
      else if (t.type === 'damage') {
        if (Math.abs(t.lengthAfter - t.lengthBefore) > 0.001) {
          reconcileFailures++;
        }
      }
    }
    const expected = round2(r.originalLength - cutSum + adjDelta);
    if (Math.abs(expected - r.remainingLength) > 0.001) {
      reconcileFailures++;
    }
  }
  allPassed &= report(
    'Every roll reconciles (original - cuts +/- adjustments = remaining)',
    reconcileFailures === 0,
    `checked=${rolls.length}, mismatches=${reconcileFailures}`
  );

  // 4. Counts of low-stock, zero-roll, inactive products and damaged rolls
  const availRollAgg = await Roll.aggregate([
    { $match: { status: 'available' } },
    { $group: { _id: '$product', totalLength: { $sum: '$remainingLength' } } },
  ]);
  const availMap = new Map(availRollAgg.map(a => [a._id.toString(), round2(a.totalLength)]));

  const totalRollCounts = await Roll.aggregate([
    { $group: { _id: '$product', count: { $sum: 1 } } },
  ]);
  const rollCountMap = new Map(totalRollCounts.map(a => [a._id.toString(), a.count]));

  const activeProducts = products.filter(p => p.isActive);
  const lowStockCount = activeProducts.filter(
    p => (availMap.get(p._id.toString()) ?? 0) < (p.minStockLevel || 0)
  ).length;
  const zeroRollCount = activeProducts.filter(
    p => (rollCountMap.get(p._id.toString()) ?? 0) === 0
  ).length;
  const inactiveCount = products.filter(p => !p.isActive).length;
  const damagedCount = rolls.filter(r => r.status === 'damaged').length;

  allPassed &= report(
    'Distribution counts',
    lowStockCount > 0 && zeroRollCount > 0 && inactiveCount > 0 && damagedCount > 0,
    `lowStock=${lowStockCount}, zeroRoll=${zeroRollCount}, inactive=${inactiveCount}, damagedRolls=${damagedCount}`
  );

  // 5. No former company name anywhere in any collection
  const [vendors, purchases, counters, enquiries] = await Promise.all([
    Vendor.find().lean(),
    Purchase.find().lean(),
    Counter.find().lean(),
    Enquiry.find().lean(),
  ]);
  const forbiddenName = ['soft', 'rate'].join('');
  const regex = new RegExp(forbiddenName, 'i');
  const collectionsData = [
    ['products', products],
    ['vendors', vendors],
    ['purchases', purchases],
    ['rolls', rolls],
    ['transactions', txns],
    ['counters', counters],
    ['enquiries', enquiries],
  ];
  const forbiddenHits = [];
  for (const [name, docs] of collectionsData) {
    if (regex.test(JSON.stringify(docs))) forbiddenHits.push(name);
  }
  allPassed &= report(
    'No former company name text in any collection',
    forbiddenHits.length === 0,
    forbiddenHits.length ? `found in: ${forbiddenHits.join(', ')}` : 'clean'
  );

  // 6. Dashboard totals using exact dashboardController aggregation
  const dashAgg = await Roll.aggregate([
    { $match: { status: 'available' } },
    {
      $group: {
        _id: null,
        totalAvailableRolls: { $sum: 1 },
        totalAvailableMetres: { $sum: '$remainingLength' },
        totalInventoryValue: {
          $sum: { $multiply: ['$remainingLength', '$pricePerMetre'] },
        },
      },
    },
  ]);
  const stats = dashAgg[0] || {
    totalAvailableRolls: 0,
    totalAvailableMetres: 0,
    totalInventoryValue: 0,
  };
  allPassed &= report(
    'Dashboard totals',
    stats.totalAvailableRolls > 0 && stats.totalAvailableMetres > 0 && stats.totalInventoryValue > 0,
    `activeProducts=${activeProducts.length}, availableRolls=${stats.totalAvailableRolls}, ` +
    `availableMetres=${round2(stats.totalAvailableMetres)}, value=${round2(stats.totalInventoryValue)}`
  );

  console.log(
    `\nCollection counts: products=${products.length}, vendors=${vendors.length}, ` +
    `purchases=${purchases.length}, rolls=${rolls.length}, transactions=${txns.length}, counters=${counters.length}`
  );
  console.log(allPassed ? '\nOVERALL: PASS' : '\nOVERALL: FAIL');
  return Boolean(allPassed);
}

if (require.main === module) {
  connectDB()
    .then(() => verifySeed())
    .then(async ok => {
      await mongoose.disconnect();
      process.exit(ok ? 0 : 1);
    })
    .catch(async err => {
      console.error('Verification failed:', err);
      await mongoose.disconnect();
      process.exit(1);
    });
}

module.exports = { verifySeed };
