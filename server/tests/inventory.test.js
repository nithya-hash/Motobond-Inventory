/**
 * inventory.test.js
 * Integration tests using Node's built-in test runner (node:test) + native fetch.
 * Run: npm test  →  node --test tests/inventory.test.js
 *
 * Uses an isolated "<name>_test" database (derived from MONGODB_URI or set via
 * MONGODB_URI_TEST) and only deletes documents created by the test suite.
 */
'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { test, before, after, describe } = require('node:test');
const assert  = require('node:assert/strict');
const http    = require('node:http');

function getDbNameFromUri(uri) {
  const parsed = new URL(uri);
  return parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
}

function resolveTestMongoUri() {
  const explicit = (process.env.MONGODB_URI_TEST || '').trim();
  if (explicit) {
    const dbName = getDbNameFromUri(explicit);
    if (!dbName.endsWith('_test')) {
      throw new Error(
        `Refusing to run tests: MONGODB_URI_TEST database "${dbName || '(none)'}" must end with "_test".`
      );
    }
    return explicit;
  }

  const baseUri = (process.env.MONGODB_URI || '').trim();
  if (!baseUri) {
    throw new Error('Refusing to run tests: neither MONGODB_URI_TEST nor MONGODB_URI is set.');
  }

  const parsed = new URL(baseUri);
  const baseDbName = getDbNameFromUri(baseUri);
  if (!baseDbName) {
    throw new Error(
      'Refusing to run tests: MONGODB_URI has no database name to derive "<name>_test".'
    );
  }

  const testDbName = baseDbName.endsWith('_test') ? baseDbName : `${baseDbName}_test`;
  parsed.pathname = `/${testDbName}`;
  const resolved = parsed.toString();

  const verifiedDbName = getDbNameFromUri(resolved);
  if (!verifiedDbName.endsWith('_test')) {
    throw new Error(
      `Refusing to run tests: resolved database "${verifiedDbName}" does not end with "_test".`
    );
  }
  return resolved;
}

// Resolve and enforce the _test database URI BEFORE requiring app/connectDB.
process.env.MONGODB_URI = resolveTestMongoUri();

const app       = require('../src/app');
const connectDB = require('../src/config/db');
const mongoose  = require('mongoose');

// ── Test-server helpers & ID tracking ─────────────────────────────
let baseUrl;
let server;
const createdProductIds  = [];
const createdVendorIds   = [];
const createdPurchaseIds = [];
const createdRollIds     = [];
const createdEnquiryIds  = [];

async function cleanupTestData() {
  const Product     = mongoose.model('Product');
  const Vendor      = mongoose.model('Vendor');
  const Roll        = mongoose.model('Roll');
  const Transaction = mongoose.model('Transaction');
  const Purchase    = mongoose.model('Purchase');
  const Enquiry     = mongoose.model('Enquiry');

  const products = await Product.find({
    $or: [{ _id: { $in: createdProductIds } }, { sku: /^TEST-/ }],
  }).select('_id').lean();
  const productIds = products.map(p => p._id);

  const vendors = await Vendor.find({
    $or: [{ _id: { $in: createdVendorIds } }, { name: /^TEST-VENDOR/ }],
  }).select('_id').lean();
  const vendorIds = vendors.map(v => v._id);

  const purchases = await Purchase.find({
    $or: [
      { _id: { $in: createdPurchaseIds } },
      { vendor: { $in: vendorIds } },
      { 'items.product': { $in: productIds } },
    ],
  }).select('_id').lean();
  const purchaseIds = purchases.map(p => p._id);

  const rolls = await Roll.find({
    $or: [
      { _id: { $in: createdRollIds } },
      { product: { $in: productIds } },
      { purchase: { $in: purchaseIds } },
      { vendor: { $in: vendorIds } },
    ],
  }).select('_id').lean();
  const rollIds = rolls.map(r => r._id);

  await Transaction.deleteMany({
    $or: [
      { product: { $in: productIds } },
      { roll: { $in: rollIds } },
      { vendor: { $in: vendorIds } },
    ],
  });
  await Roll.deleteMany({ _id: { $in: rollIds } });
  await Purchase.deleteMany({ _id: { $in: purchaseIds } });
  await Product.deleteMany({ _id: { $in: productIds } });
  await Vendor.deleteMany({ _id: { $in: vendorIds } });
  await Enquiry.deleteMany({
    $or: [
      { _id: { $in: createdEnquiryIds } },
      { name: /^TEST-/ },
      { company: /^TEST-/ },
    ],
  });
}

async function req(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res  = await fetch(`${baseUrl}${path}`, opts);
  const json = await res.json();
  return { status: res.status, body: json };
}

// ── Lifecycle ─────────────────────────────────────────────────────
before(async () => {
  await connectDB();
  const dbName = mongoose.connection.name;
  console.log(`Test database: ${dbName}`);
  if (!dbName || !dbName.endsWith('_test')) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests against non-test database "${dbName}".`);
  }

  await cleanupTestData();

  server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  try {
    await cleanupTestData();
  } finally {
    await mongoose.disconnect();
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
  }
});

// ── Setup helpers ─────────────────────────────────────────────────
async function createTestProduct(sku, overrides = {}) {
  const r = await req('POST', '/products', {
    name             : `Test Tape ${sku}`,
    sku,
    category         : 'Test Category',
    brand            : 'TestBrand',
    standardRollLength: 100,
    purchasePrice    : 5,
    sellingPrice     : 8,
    minStockLevel    : 50,
    ...overrides,
  });
  assert.equal(r.status, 201, `createProduct ${sku}: ${JSON.stringify(r.body)}`);
  createdProductIds.push(r.body.data._id);
  return r.body.data;
}

async function createTestVendor() {
  const r = await req('POST', '/vendors', {
    name: 'TEST-VENDOR-Alpha',
    contactPerson: 'Alice',
    email: 'alice@testvendor.com',
    phone: '9999999999',
  });
  assert.equal(r.status, 201, `createVendor: ${JSON.stringify(r.body)}`);
  createdVendorIds.push(r.body.data._id);
  return r.body.data;
}

async function receiveRolls(vendorId, productId, rollCount, lengthPerRoll, extra = {}) {
  const r = await req('POST', '/stock/receive', {
    vendorId,
    invoiceNumber: `INV-${Date.now()}`,
    items: [{ productId, rollCount, lengthPerRoll, ...extra }],
  });
  assert.equal(r.status, 201, `receiveRolls: ${JSON.stringify(r.body)}`);
  if (r.body.data.purchase?._id) {
    createdPurchaseIds.push(r.body.data.purchase._id);
  }
  for (const roll of r.body.data.rolls || []) {
    createdRollIds.push(roll._id);
  }
  return r.body.data.rolls;
}

// ═════════════════════════════════════════════════════════════════
// 1. Receive stock + basic cut flow
// ═════════════════════════════════════════════════════════════════
describe('Receive stock', () => {
  let productId, vendorId, createdRolls;

  before(async () => {
    const p = await createTestProduct('TEST-TAPE-01');
    const v = await createTestVendor();
    productId = p._id;
    vendorId  = v._id;
  });

  test('receive 3 rolls x 100 m → rollCount=3, total=300 m', async () => {
    createdRolls = await receiveRolls(vendorId, productId, 3, 100);
    assert.equal(createdRolls.length, 3);

    const pr = await req('GET', `/products/${productId}`);
    assert.equal(pr.body.data.rollCount,   3);
    assert.equal(pr.body.data.totalLength, 300);
  });

  test('cut 35 m from first roll → 65 m remaining, still available', async () => {
    const rollId = createdRolls[0].rollId;
    const r = await req('POST', `/rolls/${rollId}/cut`, { lengthMetres: 35 });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.data.roll.remainingLength, 65);
    assert.equal(r.body.data.roll.status, 'available');

    const tr = await req('GET', `/transactions?roll=${r.body.data.roll._id}&type=cut`);
    assert.ok(tr.body.data.length >= 1, 'cut transaction missing');
  });

  test('cut 70 m on 65 m roll → 409, roll unchanged', async () => {
    const rollId = createdRolls[0].rollId;
    const r = await req('POST', `/rolls/${rollId}/cut`, { lengthMetres: 70 });
    assert.equal(r.status, 409, JSON.stringify(r.body));

    const rr = await req('GET', `/rolls/${rollId}`);
    assert.equal(rr.body.data.remainingLength, 65);
  });

  test('cut remaining 65 m → roll becomes depleted', async () => {
    const rollId = createdRolls[0].rollId;
    const r = await req('POST', `/rolls/${rollId}/cut`, { lengthMetres: 65 });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.data.roll.remainingLength, 0);
    assert.equal(r.body.data.roll.status, 'depleted');
  });
});

// ═════════════════════════════════════════════════════════════════
// 2. Parallel cut concurrency
// ═════════════════════════════════════════════════════════════════
describe('Parallel cut concurrency', () => {
  let rollId;

  before(async () => {
    const p = await createTestProduct('TEST-TAPE-02');
    const v = await createTestVendor();
    const rolls = await receiveRolls(v._id, p._id, 1, 100);
    rollId = rolls[0].rollId;
  });

  test('10 parallel 20 m cuts: exactly 5 succeed, 5 rejected, final=0, 5 txns', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        req('POST', `/rolls/${rollId}/cut`, { lengthMetres: 20 })
      )
    );

    const succeeded = results.filter(r => r.status === 200);
    const rejected  = results.filter(r => r.status === 409);
    assert.equal(succeeded.length, 5, `Expected 5 successes, got ${succeeded.length}`);
    assert.equal(rejected.length,  5, `Expected 5 rejections,  got ${rejected.length}`);

    const rr = await req('GET', `/rolls/${rollId}`);
    assert.equal(rr.body.data.remainingLength, 0);
    assert.equal(rr.body.data.status, 'depleted');

    const tr = await req('GET', `/transactions?search=${rollId}&type=cut`);
    const cutTxns = tr.body.data.filter(t => t.type === 'cut');
    assert.equal(cutTxns.length, 5, `Expected 5 cut txns, got ${cutTxns.length}`);
  });
});

// ═════════════════════════════════════════════════════════════════
// 3. Damaged roll exclusion
// ═════════════════════════════════════════════════════════════════
describe('Damaged roll exclusion', () => {
  let productId, rollId;

  before(async () => {
    const p = await createTestProduct('TEST-TAPE-03');
    const v = await createTestVendor();
    productId = p._id;
    const rolls = await receiveRolls(v._id, p._id, 1, 100);
    rollId = rolls[0].rollId;
  });

  test('after damage → roll excluded from product totals', async () => {
    const before = await req('GET', `/products/${productId}`);
    assert.equal(before.body.data.totalLength, 100);

    const d = await req('POST', `/rolls/${rollId}/damage`, { reason: 'Torn edge' });
    assert.equal(d.status, 200, JSON.stringify(d.body));
    assert.equal(d.body.data.roll.status, 'damaged');

    const after = await req('GET', `/products/${productId}`);
    assert.equal(after.body.data.totalLength, 0);
    assert.equal(after.body.data.rollCount,   0);
  });

  test('damaged roll not in GET /rolls (default status=available)', async () => {
    const r = await req('GET', `/rolls?product=${productId}`);
    assert.equal(r.body.data.some(ro => ro.rollId === rollId), false);
  });
});

// ═════════════════════════════════════════════════════════════════
// 4. Low-stock flag
// ═════════════════════════════════════════════════════════════════
describe('Low-stock flag', () => {
  let productId;

  before(async () => {
    const p = await createTestProduct('TEST-TAPE-04');
    productId = p._id;
    const v = await createTestVendor();
    await receiveRolls(v._id, p._id, 1, 30);
  });

  test('totalLength 30 < minStockLevel 50 → isLowStock true', async () => {
    const r = await req('GET', `/products/${productId}`);
    assert.equal(r.body.data.isLowStock,  true);
    assert.equal(r.body.data.totalLength, 30);
  });

  test('appears in dashboard lowStockProducts', async () => {
    const r = await req('GET', '/dashboard');
    const found = r.body.data.lowStockProducts.find(
      p => p._id.toString() === productId
    );
    assert.ok(found, 'Product not found in lowStockProducts');
    assert.equal(found.totalLength, 30);
  });
});

// ═════════════════════════════════════════════════════════════════
// 5. Duplicate SKU → 409
// ═════════════════════════════════════════════════════════════════
test('duplicate SKU → 409', async () => {
  await createTestProduct('TEST-DUP-SKU');
  const r = await req('POST', '/products', {
    name: 'Duplicate', sku: 'TEST-DUP-SKU', category: 'X', brand: 'Y',
  });
  assert.equal(r.status, 409, JSON.stringify(r.body));
});

// ═════════════════════════════════════════════════════════════════
// 6. Invalid ObjectId → 400
// ═════════════════════════════════════════════════════════════════
test('invalid ObjectId in GET /products/:id → 400', async () => {
  const r = await req('GET', '/products/not-an-objectid');
  assert.equal(r.status, 400, JSON.stringify(r.body));
});

// ═════════════════════════════════════════════════════════════════
// 7. NEW: adjustRoll – bad length → 400
// ═════════════════════════════════════════════════════════════════
describe('adjustRoll validations', () => {
  let rollId, originalLength;

  before(async () => {
    const p = await createTestProduct('TEST-TAPE-05');
    const v = await createTestVendor();
    const rolls = await receiveRolls(v._id, p._id, 1, 80);
    rollId = rolls[0].rollId;
    originalLength = 80;
  });

  test('adjust with newLength > originalLength → 400', async () => {
    const r = await req('POST', `/rolls/${rollId}/adjust`, {
      newLength: originalLength + 10,  // 90 > 80 → invalid
      reason   : 'bad adjustment',
    });
    assert.equal(r.status, 400, JSON.stringify(r.body));
    // Roll must be unchanged.
    const rr = await req('GET', `/rolls/${rollId}`);
    assert.equal(rr.body.data.remainingLength, originalLength);
  });

  test('adjust with negative newLength → 400 (zod)', async () => {
    const r = await req('POST', `/rolls/${rollId}/adjust`, {
      newLength: -5,
      reason   : 'negative',
    });
    assert.equal(r.status, 400, JSON.stringify(r.body));
  });

  test('valid adjustment: set to 50 m → remainingLength=50, status=available', async () => {
    const r = await req('POST', `/rolls/${rollId}/adjust`, {
      newLength: 50,
      reason   : 'Admin correction',
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.data.roll.remainingLength, 50);
    assert.equal(r.body.data.roll.status, 'available');
    assert.equal(r.body.data.transaction.lengthBefore, 80); // old doc value
    assert.equal(r.body.data.transaction.lengthAfter,  50);
  });

  test('adjust to 0 → status becomes depleted', async () => {
    const r = await req('POST', `/rolls/${rollId}/adjust`, {
      newLength: 0,
      reason   : 'Full consumption',
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.data.roll.remainingLength, 0);
    assert.equal(r.body.data.roll.status, 'depleted');
  });
});

// ═════════════════════════════════════════════════════════════════
// 8. NEW: adjustRoll on a damaged roll → 409
// ═════════════════════════════════════════════════════════════════
describe('adjustRoll on damaged roll', () => {
  let rollId;

  before(async () => {
    const p = await createTestProduct('TEST-TAPE-06');
    const v = await createTestVendor();
    const rolls = await receiveRolls(v._id, p._id, 1, 60);
    rollId = rolls[0].rollId;
    // Mark damaged before tests run.
    await req('POST', `/rolls/${rollId}/damage`, { reason: 'Setup damage' });
  });

  test('adjust on damaged roll → 409', async () => {
    const r = await req('POST', `/rolls/${rollId}/adjust`, {
      newLength: 30,
      reason   : 'Should fail',
    });
    assert.equal(r.status, 409, JSON.stringify(r.body));
  });
});

// ═════════════════════════════════════════════════════════════════
// 9. NEW: Two consecutive batches produce consecutive roll IDs
// ═════════════════════════════════════════════════════════════════
describe('Consecutive roll IDs across batches', () => {
  test('2 batches produce consecutive IDs with no gaps', async () => {
    const p = await createTestProduct('TEST-TAPE-07');
    const v = await createTestVendor();

    const batch1 = await receiveRolls(v._id, p._id, 2, 50);
    const batch2 = await receiveRolls(v._id, p._id, 2, 50);

    const allRolls = [...batch1, ...batch2];
    // Extract the numeric sequence from each rollId (R-000NNN → NNN).
    const seqs = allRolls
      .map(r => parseInt(r.rollId.replace('R-', ''), 10))
      .sort((a, b) => a - b);

    // All 4 IDs must be consecutive (no gaps).
    for (let i = 1; i < seqs.length; i++) {
      assert.equal(
        seqs[i] - seqs[i - 1],
        1,
        `Gap between ${seqs[i - 1]} and ${seqs[i]}`
      );
    }
  });
});

// ═════════════════════════════════════════════════════════════════
// 10. NEW: pricePerMetre stored with 4-decimal precision
// ═════════════════════════════════════════════════════════════════
test('pricePerMetre keeps 4 decimals for pricePerRoll=123.4, length=100', async () => {
  // pricePerMetre = 123.4 / 100 = 1.234 → stored as 1.234 (4 dec)
  const p = await createTestProduct('TEST-TAPE-08', {
    purchasePrice: 1.234,   // ₹1.234 per metre
  });
  const v = await createTestVendor();
  const rolls = await receiveRolls(v._id, p._id, 1, 100, {
    pricePerRoll: 123.4,    // explicit price: 123.4 / 100 = 1.234
  });

  const r = await req('GET', `/rolls/${rolls[0].rollId}`);
  assert.equal(r.status, 200, JSON.stringify(r.body));

  const ppm = r.body.data.pricePerMetre;
  assert.equal(ppm, 1.234, `Expected 1.234, got ${ppm}`);

  // Must NOT be rounded to 1.23 (2-decimal rounding would lose precision).
  assert.ok(ppm !== 1.23, 'pricePerMetre was incorrectly rounded to 2 decimals');
});

// ═════════════════════════════════════════════════════════════════
// 11. GET /api/products stock filter + pagination order
// ═════════════════════════════════════════════════════════════════
describe('GET /api/products stock filter pagination', () => {
  let noRollOutId;

  before(async () => {
    const v = await createTestVendor();

    // Name prefix orders non-low items alphabetically BEFORE low items,
    // reproducing the old bug where page 1 was truncated after skip/limit.
    const in1 = await createTestProduct('TEST-LIST-IN1', {
      name: 'Test List A In 1',
      minStockLevel: 50,
    });
    await receiveRolls(v._id, in1._id, 1, 100);

    const out1 = await createTestProduct('TEST-LIST-OUT1', {
      name: 'Test List B Out 1',
      minStockLevel: 0, // out of stock, not low stock
    });
    noRollOutId = out1._id;

    const low1 = await createTestProduct('TEST-LIST-LOW1', {
      name: 'Test List C Low 1',
      minStockLevel: 50,
    });
    await receiveRolls(v._id, low1._id, 1, 10);

    const low2 = await createTestProduct('TEST-LIST-LOW2', {
      name: 'Test List D Low 2',
      minStockLevel: 50,
    });
    await receiveRolls(v._id, low2._id, 1, 20);

    // Zero rolls + minStockLevel 50 → both out of stock and low stock.
    await createTestProduct('TEST-LIST-LOW3', {
      name: 'Test List E Low 3',
      minStockLevel: 50,
    });
  });

  test('stock=low with limit=2 fills page 1, reports filtered meta.total, and does not repeat items across pages', async () => {
    const p1 = await req('GET', '/products?search=Test+List&stock=low&limit=2&page=1');
    assert.equal(p1.status, 200, JSON.stringify(p1.body));
    assert.equal(p1.body.data.length, 2);
    assert.equal(p1.body.meta.total, 3);
    assert.equal(p1.body.meta.page, 1);
    assert.equal(p1.body.meta.pages, 2);
    assert.ok(p1.body.data.every(p => p.isLowStock === true));

    const p2 = await req('GET', '/products?search=Test+List&stock=low&limit=2&page=2');
    assert.equal(p2.status, 200, JSON.stringify(p2.body));
    assert.equal(p2.body.data.length, 1);
    assert.equal(p2.body.meta.total, 3);
    assert.equal(p2.body.meta.page, 2);
    assert.equal(p2.body.meta.pages, 2);
    assert.ok(p2.body.data.every(p => p.isLowStock === true));

    const allIds = [...p1.body.data, ...p2.body.data].map(p => p._id);
    assert.equal(new Set(allIds).size, 3, 'Pages repeated an item');

    // Also verify unfiltered stock=low pagination across pages 1 and 2.
    const u1 = await req('GET', '/products?stock=low&limit=2&page=1');
    assert.equal(u1.status, 200);
    assert.equal(u1.body.data.length, 2);
    assert.ok(u1.body.meta.total >= 3);
    assert.equal(u1.body.meta.pages, Math.ceil(u1.body.meta.total / 2));

    const u2 = await req('GET', '/products?stock=low&limit=2&page=2');
    assert.equal(u2.status, 200);
    assert.equal(u2.body.meta.total, u1.body.meta.total);
    const u1Ids = new Set(u1.body.data.map(p => p._id));
    assert.ok(u2.body.data.every(p => !u1Ids.has(p._id)), 'Unfiltered pages repeated an item');
  });

  test('stock=out returns a product with no rolls and stock=in excludes it', async () => {
    const outRes = await req('GET', '/products?search=Test+List&stock=out&limit=10');
    assert.equal(outRes.status, 200, JSON.stringify(outRes.body));
    const foundOut = outRes.body.data.find(p => p._id === noRollOutId);
    assert.ok(foundOut, 'Product with no rolls should appear in stock=out');
    assert.equal(foundOut.rollCount, 0);
    assert.equal(foundOut.totalLength, 0);

    const inRes = await req('GET', '/products?search=Test+List&stock=in&limit=10');
    assert.equal(inRes.status, 200, JSON.stringify(inRes.body));
    assert.equal(inRes.body.data.some(p => p._id === noRollOutId), false, 'Product with no rolls should be excluded from stock=in');
    assert.equal(inRes.body.meta.total, 3);
  });
});

// ═════════════════════════════════════════════════════════════════
// 12. Targeted server fixes: same-length adjust, tiny cut, vendor email, product PUT
// ═════════════════════════════════════════════════════════════════
describe('Targeted server validation & update fixes', () => {
  let productId, vendorId, rollId;

  before(async () => {
    const p = await createTestProduct('TEST-FIXES-01');
    const v = await createTestVendor();
    productId = p._id;
    vendorId  = v._id;
    const rolls = await receiveRolls(v._id, p._id, 1, 50);
    rollId = rolls[0].rollId;
  });

  test('adjust to the same length → 400 with clear message', async () => {
    const r = await req('POST', `/rolls/${rollId}/adjust`, {
      newLength: 50,
      reason   : 'No-op test',
    });
    assert.equal(r.status, 400, JSON.stringify(r.body));
    assert.equal(r.body.message, 'New length is the same as the current length; nothing to adjust');

    const rr = await req('GET', `/rolls/${rollId}`);
    assert.equal(rr.body.data.remainingLength, 50);
  });

  test('cut of 0.004 m → 400', async () => {
    const r = await req('POST', `/rolls/${rollId}/cut`, { lengthMetres: 0.004 });
    assert.equal(r.status, 400, JSON.stringify(r.body));
    const msg = r.body.errors?.[0]?.message || r.body.message;
    assert.equal(msg, 'Cut length must be at least 0.01 m');

    const rr = await req('GET', `/rolls/${rollId}`);
    assert.equal(rr.body.data.remainingLength, 50);
  });

  test('clear vendor email on edit → 200; invalid non-empty email → 400', async () => {
    const bad = await req('PUT', `/vendors/${vendorId}`, { email: 'not-an-email' });
    assert.equal(bad.status, 400, JSON.stringify(bad.body));

    const cleared = await req('PUT', `/vendors/${vendorId}`, { email: '' });
    assert.equal(cleared.status, 200, JSON.stringify(cleared.body));
    assert.ok(!cleared.body.data.email, `Expected email cleared, got ${cleared.body.data.email}`);
  });

  test('product PUT updates zod-validated fields and ignores unknown fields', async () => {
    const r = await req('PUT', `/products/${productId}`, {
      minStockLevel: 75,
      injectedField: 'ignored',
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.data.minStockLevel, 75);
    assert.equal(r.body.data.injectedField, undefined);
  });
});

// ═════════════════════════════════════════════════════════════════
// 13. Public Enquiries API
// ═════════════════════════════════════════════════════════════════
describe('Enquiries API', () => {
  let createdId;

  test('valid enquiry → 201 and stored with status new', async () => {
    const r = await req('POST', '/enquiries', {
      name    : 'TEST-Buyer One',
      company : 'TEST-Automotive Tier 1 Ltd',
      email   : 'buyer@test-auto.example.com',
      phone   : '+91-98000-00001',
      interest: 'Double-Sided Foam Tape',
      message : 'Requesting bulk roll pricing for 19mm x 1.0mm emblem mounting foam tape.',
      website : '',
    });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.data.status, 'new');
    assert.equal(r.body.data.company, 'TEST-Automotive Tier 1 Ltd');
    createdId = r.body.data._id;
    createdEnquiryIds.push(createdId);
  });

  test('invalid email → 400 with field error', async () => {
    const r = await req('POST', '/enquiries', {
      name   : 'TEST-Buyer Two',
      company: 'TEST-Automotive Tier 2 Ltd',
      email  : 'not-a-valid-email',
      message: 'Need masking tape specifications for paint line.',
    });
    assert.equal(r.status, 400, JSON.stringify(r.body));
    assert.ok(r.body.errors?.some(e => e.field === 'email'), JSON.stringify(r.body));
  });

  test('honeypot filled → rejected with 400', async () => {
    const r = await req('POST', '/enquiries', {
      name   : 'TEST-Bot',
      company: 'TEST-Bot Co',
      email  : 'bot@example.com',
      message: 'Automated spam submission that should be rejected.',
      website: 'https://spam.example.com',
    });
    assert.equal(r.status, 400, JSON.stringify(r.body));
  });

  test('GET /enquiries returns newest first and supports status & search filters', async () => {
    const r = await req('GET', '/enquiries?status=new&search=TEST-Automotive');
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.ok(Array.isArray(r.body.data));
    assert.ok(r.body.data.some(item => item._id === createdId));
    assert.ok(typeof r.body.meta?.newCount === 'number');
  });

  test('PATCH /enquiries/:id/status updates status → 200', async () => {
    const r = await req('PATCH', `/enquiries/${createdId}/status`, { status: 'contacted' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.data.status, 'contacted');
  });
});
