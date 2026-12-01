const path = require('path');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const Roll = require('../models/Roll');
const Transaction = require('../models/Transaction');
const Counter = require('../models/Counter');
const Enquiry = require('../models/Enquiry');

const DB_DIR = path.resolve(__dirname, '../../../database');
const BATCH_SIZE = 250;

const COLLECTION_MODELS = [
  { name: 'products', model: Product },
  { name: 'vendors', model: Vendor },
  { name: 'purchases', model: Purchase },
  { name: 'rolls', model: Roll },
  { name: 'transactions', model: Transaction },
  { name: 'counters', model: Counter },
  { name: 'enquiries', model: Enquiry },
];

// Convert ObjectIds and Dates to compact JSON-safe tags so references & timestamps survive round-trip.
function serializeDoc(val) {
  if (val === null || val === undefined) return val;
  if (val instanceof mongoose.Types.ObjectId || (val._bsontype === 'ObjectId')) {
    return { $oid: val.toString() };
  }
  if (val instanceof Date) {
    return { $date: val.toISOString() };
  }
  if (Array.isArray(val)) return val.map(serializeDoc);
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = serializeDoc(v);
    }
    return out;
  }
  return val;
}

function deserializeDoc(val) {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) return val.map(deserializeDoc);
  if (typeof val === 'object') {
    const keys = Object.keys(val);
    if (keys.length === 1 && keys[0] === '$oid') {
      return new mongoose.Types.ObjectId(val.$oid);
    }
    if (keys.length === 1 && keys[0] === '$date') {
      return new Date(val.$date);
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = deserializeDoc(v);
    }
    return out;
  }
  return val;
}

module.exports = {
  DB_DIR,
  BATCH_SIZE,
  COLLECTION_MODELS,
  serializeDoc,
  deserializeDoc,
};
