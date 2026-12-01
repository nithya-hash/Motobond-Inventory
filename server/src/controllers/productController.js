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

    // Filter and enrich in one aggregation BEFORE pagination so meta.total/pages reflect filtered results.
    const pipeline = [
      { $match: filter },
      {
        $lookup: {
          from    : Roll.collection.name,
          let     : { pid: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$product', '$$pid'] },
                    { $eq: ['$status', 'available'] },
                  ],
                },
              },
            },
            {
              $group: {
                _id        : null,
                rollCount  : { $sum: 1 },
                totalLength: { $sum: '$remainingLength' },
              },
            },
          ],
          as: 'stockInfo',
        },
      },
      {
        $addFields: {
          _stock: { $arrayElemAt: ['$stockInfo', 0] },
        },
      },
      {
        $addFields: {
          rollCount  : { $ifNull: ['$_stock.rollCount', 0] },
          totalLength: { $round: [{ $ifNull: ['$_stock.totalLength', 0] }, 2] },
        },
      },
      {
        $addFields: {
          isLowStock: {
            $lt: ['$totalLength', { $ifNull: ['$minStockLevel', 0] }],
          },
        },
      },
      { $project: { stockInfo: 0, _stock: 0 } },
    ];

    const stockMatch =
      stock === 'low' ? { isLowStock: true }
      : stock === 'out' ? { totalLength: 0 }
      : stock === 'in'  ? { totalLength: { $gt: 0 } }
      : null;

    if (stockMatch) pipeline.push({ $match: stockMatch });

    pipeline.push(
      { $sort: { name: 1, _id: 1 } },
      {
        $facet: {
          data: [{ $skip: skip }, { $limit: limit }],
          meta: [{ $count: 'total' }],
        },
      }
    );

    const [aggResult] = await Product.aggregate(pipeline);
    const data  = aggResult?.data || [];
    const total = aggResult?.meta?.[0]?.total || 0;

    res.json({
      success: true,
      data,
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
    // Update strictly from zod-validated payload (never raw req.body).
    const updates = req.validated ?? {};
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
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
