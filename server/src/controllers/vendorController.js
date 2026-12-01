const Vendor   = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const Roll     = require('../models/Roll');
const { appError, escapeRegex, parsePagination, isValidObjectId } = require('../middleware/helpers');

// ── GET /api/vendors ─────────────────────────────────────────────
exports.listVendors = async (req, res, next) => {
  try {
    const { search, isActive } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    filter.isActive = isActive === 'false' ? false : isActive === 'all' ? { $in: [true, false] } : true;
    if (search) {
      const re = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: re }, { contactPerson: re }, { email: re }];
    }

    const [total, vendors] = await Promise.all([
      Vendor.countDocuments(filter),
      Vendor.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    ]);

    res.json({
      success: true,
      data   : vendors,
      meta   : { total, page, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
};

// ── GET /api/vendors/:id ─────────────────────────────────────────
exports.getVendor = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid vendor ID', 400);
    const vendor = await Vendor.findById(req.params.id).lean();
    if (!vendor) throw appError('Vendor not found', 404);
    res.json({ success: true, data: vendor });
  } catch (err) { next(err); }
};

// ── POST /api/vendors ────────────────────────────────────────────
exports.createVendor = async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.email === '') delete data.email;
    const vendor = await Vendor.create(data);
    res.status(201).json({ success: true, data: vendor });
  } catch (err) { next(err); }
};

// ── PUT /api/vendors/:id ─────────────────────────────────────────
exports.updateVendor = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid vendor ID', 400);
    const setFields = { ...req.body };
    const update = {};
    if (setFields.email === '') {
      delete setFields.email;
      update.$unset = { email: 1 };
    }
    if (Object.keys(setFields).length > 0) {
      update.$set = setFields;
    }
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    );
    if (!vendor) throw appError('Vendor not found', 404);
    res.json({ success: true, data: vendor });
  } catch (err) { next(err); }
};

// ── PATCH /api/vendors/:id/status ───────────────────────────────
exports.setVendorStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid vendor ID', 400);
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') throw appError('isActive must be a boolean', 400);
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive } },
      { new: true }
    );
    if (!vendor) throw appError('Vendor not found', 404);
    res.json({ success: true, data: vendor });
  } catch (err) { next(err); }
};

// ── GET /api/vendors/:id/purchases ──────────────────────────────
// Purchase history for a vendor, newest first.
exports.getVendorPurchases = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid vendor ID', 400);
    const { page, limit, skip } = parsePagination(req.query);

    const filter = { vendor: req.params.id };
    const [total, purchases] = await Promise.all([
      Purchase.countDocuments(filter),
      Purchase.find(filter)
        .populate('items.product', 'name sku')
        .sort({ purchaseDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      success: true,
      data   : purchases,
      meta   : { total, page, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
};

// ── GET /api/vendors/:id/products ───────────────────────────────
// Distinct products purchased from this vendor + roll/metre totals.
exports.getVendorProducts = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid vendor ID', 400);
    const mongoose = require('mongoose');
    const vendorOid = new mongoose.Types.ObjectId(req.params.id);

    const agg = await Roll.aggregate([
      { $match: { vendor: vendorOid } },
      {
        $group: {
          _id            : '$product',
          totalRolls     : { $sum: 1 },
          totalMetres    : { $sum: '$originalLength' },
          lastPurchaseDate: { $max: '$purchaseDate' },
        },
      },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      {
        $project: {
          _id             : '$product._id',
          name            : '$product.name',
          sku             : '$product.sku',
          category        : '$product.category',
          totalRolls      : 1,
          totalMetres     : { $round: ['$totalMetres', 2] },
          lastPurchaseDate: 1,
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.json({ success: true, data: agg });
  } catch (err) { next(err); }
};
