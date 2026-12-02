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
const { verifySeed } = require('./verify');

const COLLECTIONS = ['products', 'vendors', 'purchases', 'rolls', 'transactions', 'counters', 'enquiries'];
const BATCH_SIZE = 250;

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

// Deterministic PRNG (Mulberry32) so every run produces the exact same data.
function createRng(seed = 20261130) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function insertInBatches(Model, docs) {
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const chunk = docs.slice(i, i + BATCH_SIZE);
    await Model.collection.insertMany(chunk);
  }
}

async function dropAppCollections() {
  const db = mongoose.connection.db;
  for (const name of COLLECTIONS) {
    try {
      await db.dropCollection(name);
    } catch (err) {
      if (err.code !== 26 && err.codeName !== 'NamespaceNotFound') {
        throw err;
      }
    }
  }
  await Promise.all([
    Product.createIndexes(),
    Vendor.createIndexes(),
    Purchase.createIndexes(),
    Roll.createIndexes(),
    Transaction.createIndexes(),
    Counter.createIndexes(),
    Enquiry.createIndexes(),
  ]);
}

function buildVendors(now) {
  const specs = [
    {
      name: 'Apex Adhesive Solutions Pvt. Ltd.',
      contactPerson: 'Rajesh Kulkarni',
      email: 'rajesh.kulkarni@example.com',
      phone: '+91-98201-44110',
      address: 'Plot 14, MIDC Bhosari, Pune, Maharashtra 411026',
      isActive: true,
    },
    {
      name: 'Vanguard Polymer Tapes LLP',
      contactPerson: 'Meera Nair',
      email: 'meera.nair@example.com',
      phone: '+91-98450-33219',
      address: '88 Peenya Industrial Area Phase II, Bengaluru, Karnataka 560058',
      isActive: true,
    },
    {
      name: 'Shakti Industrial Coatings & Tapes',
      contactPerson: 'Vikramaditya Singh',
      email: 'vikram.singh@example.com',
      phone: '+91-98112-77890',
      address: 'B-42 Sector 63, Noida, Uttar Pradesh 201301',
      isActive: true,
    },
    {
      name: 'Meridian BondTech Supplies',
      contactPerson: 'Ananya Deshmukh',
      email: 'ananya.deshmukh@example.com',
      phone: '+91-98220-61543',
      address: 'Survey 210, Chakan Industrial Estate, Pune, Maharashtra 410501',
      isActive: true,
    },
    {
      name: 'Crestline Packaging & Tapes Co.',
      contactPerson: 'Karthik Subramanian',
      email: 'karthik.subramanian@example.com',
      phone: '+91-98401-90234',
      address: '19 Ambattur Industrial Estate, Chennai, Tamil Nadu 600058',
      isActive: true,
    },
    {
      name: 'Bharati Precision Adhesives Ltd.',
      contactPerson: 'Priya Patel',
      email: 'priya.patel@example.com',
      phone: '+91-98250-55102',
      address: 'GIDC Phase III, Naroda, Ahmedabad, Gujarat 382330',
      isActive: true,
    },
    {
      name: 'Deccan Automotive Tapes Corp.',
      contactPerson: 'Suresh Reddy',
      email: 'suresh.reddy@example.com',
      phone: '+91-98490-12876',
      address: 'Plot 7, Nacharam Industrial Area, Hyderabad, Telangana 500076',
      isActive: true,
    },
    {
      name: 'Zenith Legacy Tapes Pvt. Ltd.',
      contactPerson: 'Deepak Malhotra',
      email: 'deepak.malhotra@example.com',
      phone: '+91-98100-40991',
      address: '104 Okhla Industrial Phase I, New Delhi 110020',
      isActive: false,
    },
  ];

  return specs.map(v => ({
    _id: new mongoose.Types.ObjectId(),
    ...v,
    createdAt: now,
    updatedAt: now,
  }));
}

function formatThicknessLabel(microns) {
  const mm = microns / 1000;
  return mm >= 1 ? `${mm.toFixed(1)}mm` : `${mm}mm`;
}

function buildProducts(rng, now) {
  const categories = [
    { name: 'Double-Sided Foam Tape', code: 'DF', thicknesses: [500, 800, 1000, 1200, 1500, 2000], basePrice: 14 },
    { name: 'Double-Sided Acrylic Tape', code: 'DA', thicknesses: [200, 400, 500, 800, 1000, 1200], basePrice: 22 },
    { name: 'Masking Tape', code: 'MK', thicknesses: [110, 130, 150, 170, 190], basePrice: 4.5 },
    { name: 'PET Film Tape', code: 'PT', thicknesses: [50, 75, 100, 125, 150], basePrice: 8.5 },
    { name: 'Aluminium Foil Tape', code: 'AF', thicknesses: [50, 80, 100, 120, 150], basePrice: 12 },
    { name: 'Reflective Tape', code: 'RF', thicknesses: [150, 200, 250, 300, 350], basePrice: 28 },
    { name: 'PVC Insulation Tape', code: 'PV', thicknesses: [120, 150, 180, 200, 250], basePrice: 3.8 },
    { name: 'Cloth (Gaffer) Tape', code: 'CG', thicknesses: [220, 250, 280, 310, 350], basePrice: 11 },
    { name: 'Surface Protection Film', code: 'SP', thicknesses: [40, 50, 70, 90, 110], basePrice: 6.2 },
    { name: 'Transfer Tape', code: 'TT', thicknesses: [50, 75, 100, 130, 150], basePrice: 15.5 },
    { name: 'Kapton (Polyimide) Tape', code: 'KP', thicknesses: [50, 65, 80, 100, 125], basePrice: 32 },
    { name: 'Cloth Harness Tape', code: 'CH', thicknesses: [180, 220, 260, 300, 350], basePrice: 9.5 },
  ];

  const widths = [6, 9, 12, 15, 19, 24, 25, 30, 38, 48, 50];
  const brands = [
    '3M', 'Tesa', 'Nitto Denko', 'Avery Dennison', 'Scapa',
    'Saint-Gobain', 'Lohmann', 'Berry Global', 'Intertape', 'Shurtape',
  ];
  const rollLengths = [25, 33, 50, 66, 100];

  // Generate all unique (category, width, thickness) combinations, then take 220.
  const combos = [];
  for (const cat of categories) {
    for (const w of widths) {
      for (const t of cat.thicknesses) {
        combos.push({ cat, width: w, thickness: t });
      }
    }
  }

  // Deterministic shuffle of combos
  for (let i = combos.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [combos[i], combos[j]] = [combos[j], combos[i]];
  }

  const selected = combos.slice(0, 220);
  const products = [];

  for (let i = 0; i < selected.length; i++) {
    const { cat, width, thickness } = selected[i];
    const name = `${cat.name} ${width}mm x ${formatThicknessLabel(thickness)}`;
    const sku = `MB-${cat.code}-${String(i + 1).padStart(4, '0')}`;
    const brand = brands[Math.floor(rng() * brands.length)];
    const standardRollLength = rollLengths[Math.floor(rng() * rollLengths.length)];

    const widthFactor = 0.6 + (width / 50) * 1.1;
    const purchasePrice = round2(cat.basePrice * widthFactor * (0.85 + rng() * 0.35));
    const sellingPrice = round2(purchasePrice * (1.28 + rng() * 0.27));

    // Bucket assignment: 190 healthy, 15 low-stock, 8 zero-roll, 7 inactive.
    let bucket = 'healthy';
    let isActive = true;
    if (i >= 190 && i < 205) {
      bucket = 'low-stock';
    } else if (i >= 205 && i < 213) {
      bucket = 'zero-roll';
    } else if (i >= 213) {
      bucket = 'inactive';
      isActive = false;
    }

    products.push({
      _id: new mongoose.Types.ObjectId(),
      name,
      sku,
      category: cat.name,
      brand,
      width,
      thickness,
      standardRollLength,
      purchasePrice,
      sellingPrice,
      minStockLevel: 0, // populated after roll states are finalized
      isActive,
      createdAt: now,
      updatedAt: now,
      _bucket: bucket, // stripped before insert
    });
  }

  return products;
}

function buildPurchasesAndRolls(products, activeVendors, rng, anchorEnd) {
  const stocked = products.filter(p => p._bucket === 'healthy' || p._bucket === 'low-stock');

  // Assign 1–3 distinct active vendors to every stocked product.
  // Target ~345 vendor-product lines -> ~60 purchases, ~800 rolls.
  const linesByVendor = new Map(activeVendors.map(v => [v._id.toString(), []]));

  for (let i = 0; i < stocked.length; i++) {
    const p = stocked[i];
    let vCount = 1;
    if (p._bucket === 'healthy') {
      const r = rng();
      if (r < 0.45) vCount = 1;
      else if (r < 0.85) vCount = 2;
      else vCount = 3;
    } else {
      // Low-stock products: 1 or 2 vendors, 1 roll each so total stays low.
      vCount = rng() < 0.65 ? 1 : 2;
    }

    // Pick vCount distinct vendors
    const shuffledVendors = [...activeVendors];
    for (let k = shuffledVendors.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [shuffledVendors[k], shuffledVendors[j]] = [shuffledVendors[j], shuffledVendors[k]];
    }

    for (let v = 0; v < vCount; v++) {
      const vendor = shuffledVendors[v];
      const rollCount = p._bucket === 'low-stock'
        ? 1
        : 1 + Math.floor(rng() * 4); // 1 to 4 rolls per line -> avg ~2.5 -> ~800 rolls total
      const lengthPerRoll = p.standardRollLength;
      const pricePerRoll = round2(p.purchasePrice * lengthPerRoll * (0.97 + rng() * 0.06));

      linesByVendor.get(vendor._id.toString()).push({
        product: p,
        rollCount,
        lengthPerRoll,
        pricePerRoll,
      });
    }
  }

  // Group each vendor's lines into purchases of 4–6 lines (last may be 1–6).
  const rawPurchases = [];
  for (const vendor of activeVendors) {
    const vLines = linesByVendor.get(vendor._id.toString());
    let idx = 0;
    while (idx < vLines.length) {
      const chunkSize = Math.min(6, Math.max(1, 5 + Math.floor(rng() * 2)));
      const items = vLines.slice(idx, idx + chunkSize);
      idx += chunkSize;

      // Date between 120 days ago and 3 days before anchorEnd (2026-08-02 .. 2026-11-27)
      const daysAgo = 3 + Math.floor(rng() * 117);
      const pDate = new Date(anchorEnd.getTime() - daysAgo * 86400000);
      pDate.setUTCHours(8 + Math.floor(rng() * 9), Math.floor(rng() * 60), 0, 0);

      rawPurchases.push({ vendor, items, purchaseDate: pDate });
    }
  }

  // Sort purchases chronologically for sequential invoice numbers.
  rawPurchases.sort((a, b) => a.purchaseDate - b.purchaseDate);

  const purchases = [];
  const rolls = [];
  const receiptTxns = [];
  let rollSeq = 0;

  for (let i = 0; i < rawPurchases.length; i++) {
    const rp = rawPurchases[i];
    const purchaseId = new mongoose.Types.ObjectId();
    const invoiceNumber = `INV-2026-${String(i + 1).padStart(4, '0')}`;
    const totalAmount = round2(
      rp.items.reduce((sum, item) => sum + item.pricePerRoll * item.rollCount, 0)
    );

    const yy = String(rp.purchaseDate.getUTCFullYear()).slice(-2);
    const mm = String(rp.purchaseDate.getUTCMonth() + 1).padStart(2, '0');
    const batchNo = `MB-${yy}${mm}-${String(i + 1).padStart(3, '0')}`;

    purchases.push({
      _id: purchaseId,
      vendor: rp.vendor._id,
      invoiceNumber,
      purchaseDate: rp.purchaseDate,
      items: rp.items.map(it => ({
        product: it.product._id,
        rollCount: it.rollCount,
        lengthPerRoll: it.lengthPerRoll,
        pricePerRoll: it.pricePerRoll,
      })),
      totalAmount,
      notes: `Motobond Industries stock receipt – ${invoiceNumber}`,
      createdAt: rp.purchaseDate,
      updatedAt: rp.purchaseDate,
    });

    for (const item of rp.items) {
      const pricePerMetre = round4(item.pricePerRoll / item.lengthPerRoll);
      for (let r = 0; r < item.rollCount; r++) {
        rollSeq++;
        const rollOid = new mongoose.Types.ObjectId();
        const rollId = `R-${String(rollSeq).padStart(6, '0')}`;

        rolls.push({
          _id: rollOid,
          rollId,
          product: item.product._id,
          vendor: rp.vendor._id,
          purchase: purchaseId,
          originalLength: item.lengthPerRoll,
          remainingLength: item.lengthPerRoll,
          pricePerMetre,
          status: 'available',
          purchaseDate: rp.purchaseDate,
          batchNo,
          createdAt: rp.purchaseDate,
          updatedAt: rp.purchaseDate,
          _bucket: item.product._bucket,
        });

        receiptTxns.push({
          _id: new mongoose.Types.ObjectId(),
          type: 'receipt',
          product: item.product._id,
          roll: rollOid,
          vendor: rp.vendor._id,
          quantityMetres: item.lengthPerRoll,
          lengthBefore: 0,
          lengthAfter: item.lengthPerRoll,
          notes: `Stock received – Invoice ${invoiceNumber}`,
          createdAt: rp.purchaseDate,
          updatedAt: rp.purchaseDate,
        });
      }
    }
  }

  return { purchases, rolls, receiptTxns, rollSeq };
}

function applyUsageAndBuildTransactions(products, rolls, rng, anchorEnd) {
  const extraTxns = [];
  const lowStockRollsByProduct = new Map();

  for (const roll of rolls) {
    if (roll._bucket === 'low-stock') {
      const key = roll.product.toString();
      if (!lowStockRollsByProduct.has(key)) lowStockRollsByProduct.set(key, []);
      lowStockRollsByProduct.get(key).push(roll);
    }
  }

  // Ensure every low-stock product keeps at least 1 available roll.
  const protectedAvailableIds = new Set();
  for (const [, pRolls] of lowStockRollsByProduct.entries()) {
    protectedAvailableIds.add(pRolls[0]._id.toString());
  }

  // Assign target state to each roll: ~40% untouched, ~45% partly used, ~10% depleted, ~5% damaged.
  const partlyUsedRolls = [];

  for (const roll of rolls) {
    const isProtected = protectedAvailableIds.has(roll._id.toString());
    const r = rng();
    let mode;
    if (isProtected) {
      mode = r < 0.3 ? 'untouched' : 'partly';
    } else if (r < 0.40) {
      mode = 'untouched';
    } else if (r < 0.85) {
      mode = 'partly';
    } else if (r < 0.95) {
      mode = 'depleted';
    } else {
      mode = 'damaged';
    }

    const minTs = roll.purchaseDate.getTime() + 3600000; // at least 1h after receipt
    const maxTs = anchorEnd.getTime();
    let lastTs = minTs;

    function nextTxnDate(stepIdx, totalSteps) {
      const span = Math.max(3600000, maxTs - lastTs);
      const frac = (0.15 + rng() * 0.65) / Math.max(1, totalSteps - stepIdx);
      lastTs = Math.min(maxTs, Math.round(lastTs + span * frac));
      return new Date(lastTs);
    }

    if (mode === 'partly') {
      const cutCount = 1 + Math.floor(rng() * 4); // 1–4 cuts
      let current = roll.originalLength;
      // Leave at least 10% (min 1m) remaining
      const minLeft = Math.max(1, round2(roll.originalLength * 0.1));
      for (let c = 0; c < cutCount; c++) {
        const maxCut = round2(current - minLeft);
        if (maxCut < 0.5) break;
        const cutAmt = round2(Math.min(maxCut, Math.max(0.5, maxCut * (0.2 + rng() * 0.45))));
        const after = round2(current - cutAmt);
        const dt = nextTxnDate(c, cutCount);
        extraTxns.push({
          _id: new mongoose.Types.ObjectId(),
          type: 'cut',
          product: roll.product,
          roll: roll._id,
          vendor: roll.vendor,
          quantityMetres: cutAmt,
          lengthBefore: current,
          lengthAfter: after,
          notes: `Production line cut – Job #MB-${1000 + Math.floor(rng() * 9000)}`,
          createdAt: dt,
          updatedAt: dt,
        });
        current = after;
        roll.updatedAt = dt;
      }
      roll.remainingLength = current;
      roll.status = 'available';
      partlyUsedRolls.push({ roll, lastTs });
    } else if (mode === 'depleted') {
      const cutCount = 1 + Math.floor(rng() * 4);
      let current = roll.originalLength;
      for (let c = 0; c < cutCount; c++) {
        const isLast = c === cutCount - 1;
        const cutAmt = isLast
          ? round2(current)
          : round2(Math.min(current - 0.5, Math.max(0.5, current * (0.25 + rng() * 0.35))));
        if (cutAmt <= 0) break;
        const after = round2(current - cutAmt);
        const dt = nextTxnDate(c, cutCount);
        extraTxns.push({
          _id: new mongoose.Types.ObjectId(),
          type: 'cut',
          product: roll.product,
          roll: roll._id,
          vendor: roll.vendor,
          quantityMetres: cutAmt,
          lengthBefore: current,
          lengthAfter: after,
          notes: `Production line cut – Job #MB-${1000 + Math.floor(rng() * 9000)}`,
          createdAt: dt,
          updatedAt: dt,
        });
        current = after;
        roll.updatedAt = dt;
        if (current === 0) break;
      }
      roll.remainingLength = 0;
      roll.status = 'depleted';
    } else if (mode === 'damaged') {
      // Optional 1 prior cut on ~30% of damaged rolls
      let current = roll.originalLength;
      if (rng() < 0.3 && current > 5) {
        const cutAmt = round2(current * (0.15 + rng() * 0.25));
        const after = round2(current - cutAmt);
        const cutDt = nextTxnDate(0, 2);
        extraTxns.push({
          _id: new mongoose.Types.ObjectId(),
          type: 'cut',
          product: roll.product,
          roll: roll._id,
          vendor: roll.vendor,
          quantityMetres: cutAmt,
          lengthBefore: current,
          lengthAfter: after,
          notes: `Production line cut – Job #MB-${1000 + Math.floor(rng() * 9000)}`,
          createdAt: cutDt,
          updatedAt: cutDt,
        });
        current = after;
      }
      const dmgDt = nextTxnDate(1, 2);
      const reasons = [
        'Adhesive delamination on outer layers',
        'Water damage during warehouse transfer',
        'Crushed core – unusable on dispenser',
        'Edge contamination / dust exposure',
      ];
      extraTxns.push({
        _id: new mongoose.Types.ObjectId(),
        type: 'damage',
        product: roll.product,
        roll: roll._id,
        vendor: roll.vendor,
        quantityMetres: current,
        lengthBefore: current,
        lengthAfter: current,
        notes: reasons[Math.floor(rng() * reasons.length)],
        createdAt: dmgDt,
        updatedAt: dmgDt,
      });
      roll.remainingLength = current;
      roll.status = 'damaged';
      roll.updatedAt = dmgDt;
    }
  }

  // Add ~5 adjustment transactions on partly used available rolls.
  const adjReasons = [
    'Physical stocktake recount correction',
    'Trimmed frayed leading edge',
    'Re-measured returned partial roll',
    'Audit reconciliation – shelf B4',
    'Operator measurement correction',
  ];
  const adjCount = Math.min(5, partlyUsedRolls.length);
  for (let i = 0; i < adjCount; i++) {
    const entry = partlyUsedRolls[Math.floor((i + 1) * (partlyUsedRolls.length / (adjCount + 1)))];
    const roll = entry.roll;
    const before = roll.remainingLength;
    const delta = i % 2 === 0 ? -1.5 : 1.0;
    const after = round2(Math.min(roll.originalLength, Math.max(0.5, before + delta)));
    if (after === before) continue;
    const adjDt = new Date(Math.min(anchorEnd.getTime(), entry.lastTs + 3600000));
    extraTxns.push({
      _id: new mongoose.Types.ObjectId(),
      type: 'adjustment',
      product: roll.product,
      roll: roll._id,
      vendor: roll.vendor,
      quantityMetres: round2(Math.abs(after - before)),
      lengthBefore: before,
      lengthAfter: after,
      notes: adjReasons[i % adjReasons.length],
      createdAt: adjDt,
      updatedAt: adjDt,
    });
    roll.remainingLength = after;
    roll.updatedAt = adjDt;
  }

  // Compute actual available metres per product to set minStockLevel accurately.
  const availByProduct = new Map();
  for (const roll of rolls) {
    if (roll.status === 'available') {
      const k = roll.product.toString();
      availByProduct.set(k, round2((availByProduct.get(k) || 0) + roll.remainingLength));
    }
  }

  for (const p of products) {
    const avail = availByProduct.get(p._id.toString()) || 0;
    if (p._bucket === 'healthy') {
      p.minStockLevel = round2(Math.max(5, Math.min(avail * 0.45, 75)));
    } else if (p._bucket === 'low-stock') {
      p.minStockLevel = round2(avail + 30 + Math.floor(rng() * 70));
    } else {
      p.minStockLevel = 0;
    }
  }

  return extraTxns;
}

function buildEnquiries(anchorEnd) {
  const specs = [
    {
      name: 'Rohan Mehta',
      company: 'Kalyani Tier-1 Interior Trim Systems',
      email: 'rohan.mehta@example.com',
      phone: '+91-98230-11220',
      interest: 'Double-Sided Acrylic Tape',
      message: 'Requesting sample rolls (19mm x 0.8mm) and bulk pricing for exterior emblem and trim mounting.',
      status: 'new',
      daysAgo: 1,
    },
    {
      name: 'Sneha Iyer',
      company: 'Sundaram Harness Assemblies Pvt. Ltd.',
      email: 'sneha.iyer@example.com',
      phone: '+91-98402-77410',
      interest: 'Cloth Harness Tape',
      message: 'Looking for custom 25m slit rolls of abrasion-resistant cloth harness tape for engine-bay wire looms.',
      status: 'new',
      daysAgo: 3,
    },
    {
      name: 'Arjun Deshpande',
      company: 'Pinnacle Automotive Graphics',
      email: 'arjun.deshpande@example.com',
      phone: '+91-98205-66318',
      interest: 'Surface Protection Film',
      message: 'Need monthly supply quote for 50mm surface protection film to mask painted bumper fascias in transit.',
      status: 'contacted',
      daysAgo: 7,
    },
    {
      name: 'Kavita Krishnan',
      company: 'Nava Mobility EV Components',
      email: 'kavita.krishnan@example.com',
      phone: '',
      interest: 'Kapton (Polyimide) Tape',
      message: 'Completed trial qualification on 12mm polyimide tape for battery pack busbar insulation.',
      status: 'closed',
      daysAgo: 12,
    },
  ];

  return specs.map(({ daysAgo, ...rest }) => {
    const dt = new Date(anchorEnd.getTime() - daysAgo * 86400000);
    return {
      _id: new mongoose.Types.ObjectId(),
      ...rest,
      createdAt: dt,
      updatedAt: dt,
    };
  });
}

async function main() {
  const isReset = process.argv.includes('--reset');
  await connectDB();

  const dbName = mongoose.connection.name;
  console.log(`Target database: ${dbName}`);

  const existingProducts = await Product.countDocuments();
  if (existingProducts > 0 && !isReset) {
    console.error(
      `Aborted: database "${dbName}" already contains ${existingProducts} products. ` +
      'Run with --reset (or "npm run seed:reset") to drop and reseed.'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  if (isReset) {
    console.log(`Dropping collections (${COLLECTIONS.join(', ')})...`);
    await dropAppCollections();
  }

  const rng = createRng(20261130);
  const anchorEnd = new Date('2026-11-30T18:00:00.000Z');

  const vendors = buildVendors(anchorEnd);
  const activeVendors = vendors.filter(v => v.isActive);
  const products = buildProducts(rng, anchorEnd);
  const { purchases, rolls, receiptTxns, rollSeq } = buildPurchasesAndRolls(
    products,
    activeVendors,
    rng,
    anchorEnd
  );
  const extraTxns = applyUsageAndBuildTransactions(products, rolls, rng, anchorEnd);
  const enquiries = buildEnquiries(anchorEnd);

  // Strip internal helper property _bucket before inserting.
  const cleanProducts = products.map(({ _bucket, ...rest }) => rest);
  const cleanRolls = rolls.map(({ _bucket, ...rest }) => rest);
  const allTxns = [...receiptTxns, ...extraTxns].sort((a, b) => a.createdAt - b.createdAt);

  console.log('Inserting seeded data in batches...');
  await insertInBatches(Vendor, vendors);
  await insertInBatches(Product, cleanProducts);
  await insertInBatches(Purchase, purchases);
  await insertInBatches(Roll, cleanRolls);
  await insertInBatches(Transaction, allTxns);
  await insertInBatches(Enquiry, enquiries);

  await Counter.findOneAndUpdate(
    { _id: 'rollId' },
    { $set: { seq: rollSeq } },
    { upsert: true }
  );

  console.log(
    `Seeded: ${vendors.length} vendors, ${cleanProducts.length} products, ` +
    `${purchases.length} purchases, ${cleanRolls.length} rolls, ` +
    `${allTxns.length} transactions, ${enquiries.length} enquiries (Counter rollId=${rollSeq}).`
  );

  const ok = await verifySeed();
  await mongoose.disconnect();
  process.exit(ok ? 0 : 1);
}

main().catch(async err => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
