const Purchase = require('../models/Purchase');
const { parsePagination, isValidObjectId, appError } = require('../middleware/helpers');
const mongoose = require('mongoose');

// ── GET /api/purchases ───────────────────────────────────────────
// Filters: vendor (id), from (date), to (date), page, limit
exports.listPurchases = async (req, res, next) => {
  try {
    const { vendor, from, to } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    if (vendor) {
      if (!isValidObjectId(vendor)) throw appError('Invalid vendor ID', 400);
      filter.vendor = vendor;
    }
    if (from || to) {
      filter.purchaseDate = {};
      if (from) filter.purchaseDate.$gte = new Date(from);
      if (to)   filter.purchaseDate.$lte = new Date(to);
    }

    const [total, purchases] = await Promise.all([
      Purchase.countDocuments(filter),
      Purchase.find(filter)
        .populate('vendor', 'name')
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
