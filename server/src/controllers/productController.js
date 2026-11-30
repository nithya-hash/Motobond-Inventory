const Product = require('../models/Product');
const Roll    = require('../models/Roll');
const { appError, escapeRegex, round2, parsePagination, isValidObjectId } = require('../middleware/helpers');

// ── GET /api/products ────────────────────────────────────────────
// Filters: search, category, brand, isActive (default true), stock=low|out|in
exports.listProducts = async (req, res, next) => {
  try {
    const { search, category, brand, isActive, stock } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    // Default to active products only.
    filter.isActive = isActive === 'false' ? false : isActive === 'all' ? { $in: [true, false] } : true;
    if (category) filter.category = new RegExp(escapeRegex(category), 'i');
    if (brand)    filter.brand    = new RegExp(escapeRegex(brand), 'i');
    if (search) {
      const re = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: re }, { sku: re }];
    }

    const total    = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Enrich each product with live stock figures from Roll collection.
    const ids = products.map(p => p._id);
    const stockAgg = await Roll.aggregate([
      { $match: { product: { $in: ids }, status: 'available' } },
      {
        $group: {
          _id          : '$product',
          rollCount    : { $sum: 1 },
          totalLength  : { $sum: '$remainingLength' },
        },
      },
    ]);
    const stockMap = Object.fromEntries(
      stockAgg.map(s => [s._id.toString(), s])
    );

    let result = products.map(p => {
      const s           = stockMap[p._id.toString()] || { rollCount: 0, totalLength: 0 };
      const totalLength = round2(s.totalLength);
      return {
        ...p,
        rollCount  : s.rollCount,
        totalLength,
        isLowStock : totalLength < (p.minStockLevel || 0),
      };
    });

    // Apply stock filter AFTER enrichment.
    if (stock === 'low') result = result.filter(p => p.isLowStock);
    if (stock === 'out') result = result.filter(p => p.totalLength === 0);
    if (stock === 'in')  result = result.filter(p => p.totalLength > 0);

    res.json({
      success: true,
      data   : result,
      meta   : { total, page, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
};

// ── GET /api/products/filters ────────────────────────────────────
exports.getFilters = async (req, res, next) => {
  try {
    const [categories, brands] = await Promise.all([
      Product.distinct('category', { isActive: true }),
      Product.distinct('brand',    { isActive: true }),
    ]);
    res.json({ success: true, data: { categories: categories.sort(), brands: brands.sort() } });
  } catch (err) { next(err); }
};

// ── GET /api/products/:id ────────────────────────────────────────
exports.getProduct = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid product ID', 400);

    const product = await Product.findById(req.params.id).lean();
    if (!product) throw appError('Product not found', 404);

    // Available rolls for this product.
    const rolls = await Roll.find({ product: product._id, status: 'available' })
      .populate('vendor', 'name')
      .sort({ purchaseDate: -1 })
      .lean();

    // Stock summary.
    const rollCount   = rolls.length;
    const totalLength = round2(rolls.reduce((s, r) => s + r.remainingLength, 0));

    // Distinct vendors this product was purchased from.
    const vendorAgg = await Roll.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: '$vendor' } },
      { $lookup: { from: 'vendors', localField: '_id', foreignField: '_id', as: 'v' } },
      { $unwind: '$v' },
      { $project: { _id: '$v._id', name: '$v.name' } },
    ]);

    res.json({
      success: true,
      data   : {
        ...product,
        rollCount,
        totalLength,
        isLowStock: totalLength < (product.minStockLevel || 0),
        availableRolls: rolls.map(r => ({
          rollId         : r.rollId,
          originalLength : r.originalLength,
          remainingLength: r.remainingLength,
          vendor         : r.vendor,
          purchaseDate   : r.purchaseDate,
        })),
        vendors: vendorAgg,
      },
    });
  } catch (err) { next(err); }
};

// ── POST /api/products ───────────────────────────────────────────
exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) { next(err); }
};

// ── PUT /api/products/:id ────────────────────────────────────────
exports.updateProduct = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid product ID', 400);
    // Never allow changing the _id; sku is uppercased by the model.
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!product) throw appError('Product not found', 404);
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
};

// ── PATCH /api/products/:id/status ───────────────────────────────
exports.setProductStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) throw appError('Invalid product ID', 400);
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') throw appError('isActive must be a boolean', 400);
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive } },
      { new: true }
    );
    if (!product) throw appError('Product not found', 404);
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
};
