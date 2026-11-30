const Transaction = require('../models/Transaction');
const { escapeRegex, parsePagination, isValidObjectId, appError } = require('../middleware/helpers');

// ── GET /api/transactions ────────────────────────────────────────
// Filters: type, product, roll (objectId), vendor, from, to, search
exports.listTransactions = async (req, res, next) => {
  try {
    const { type, product, roll, vendor, from, to, search } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    if (type)    filter.type    = type;
    if (product) {
      if (!isValidObjectId(product)) throw appError('Invalid product ID', 400);
      filter.product = product;
    }
    if (vendor) {
      if (!isValidObjectId(vendor)) throw appError('Invalid vendor ID', 400);
      filter.vendor = vendor;
    }
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(to);
    }

    // Search by product name/SKU or rollId – handled via population after fetch
    // for simplicity; for large datasets use a lookup + match aggregation.
    if (roll) {
      if (!isValidObjectId(roll)) throw appError('Invalid roll ID', 400);
      filter.roll = roll;
    }

    let query = Transaction.find(filter)
      .populate('product', 'name sku')
      .populate('roll',    'rollId')
      .populate('vendor',  'name')
      .sort({ createdAt: -1 });

    // If searching by product name/sku or rollId, fetch more and filter.
    if (search) {
      const re = new RegExp(escapeRegex(search), 'i');
      const all = await query.lean();
      const filtered = all.filter(t =>
        (t.product && (re.test(t.product.name) || re.test(t.product.sku))) ||
        (t.roll    && re.test(t.roll.rollId))
      );
      const total = filtered.length;
      const paged = filtered.slice(skip, skip + limit);
      return res.json({
        success: true,
        data   : paged,
        meta   : { total, page, pages: Math.ceil(total / limit) },
      });
    }

    const [total, txns] = await Promise.all([
      Transaction.countDocuments(filter),
      query.skip(skip).limit(limit).lean(),
    ]);

    res.json({
      success: true,
      data   : txns,
      meta   : { total, page, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
};
