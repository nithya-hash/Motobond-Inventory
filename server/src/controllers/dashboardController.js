const Product     = require('../models/Product');
const Roll        = require('../models/Roll');
const Transaction = require('../models/Transaction');
const { round2 }  = require('../middleware/helpers');

// ── GET /api/dashboard ───────────────────────────────────────────
exports.getDashboard = async (req, res, next) => {
  try {
    // All queries run in parallel for performance.
    const [
      totalProducts,
      rollAgg,
      lowStockData,
      recentMovements,
    ] = await Promise.all([

      // 1. Count active products.
      Product.countDocuments({ isActive: true }),

      // 2. Aggregate available rolls: count, metres, value.
      Roll.aggregate([
        { $match: { status: 'available' } },
        {
          $group: {
            _id                : null,
            totalAvailableRolls: { $sum: 1 },
            totalAvailableMetres: { $sum: '$remainingLength' },
            // Inventory value = sum(remainingLength * pricePerMetre).
            totalInventoryValue: {
              $sum: { $multiply: ['$remainingLength', '$pricePerMetre'] },
            },
          },
        },
      ]),

      // 3. Low-stock: active products where available metres < minStockLevel.
      //    Uses a two-stage aggregation so products with zero rolls still appear.
      (async () => {
        const activeProducts = await Product.find({ isActive: true })
          .select('name sku minStockLevel')
          .lean();

        const stockAgg = await Roll.aggregate([
          { $match: { status: 'available' } },
          { $group: { _id: '$product', totalLength: { $sum: '$remainingLength' } } },
        ]);
        const stockMap = Object.fromEntries(
          stockAgg.map(s => [s._id.toString(), round2(s.totalLength)])
        );

        return activeProducts
          .map(p => ({
            _id          : p._id,
            name         : p.name,
            sku          : p.sku,
            totalLength  : stockMap[p._id.toString()] ?? 0,
            minStockLevel: p.minStockLevel || 0,
          }))
          .filter(p => p.totalLength < p.minStockLevel);
      })(),

      // 4. Latest 10 transactions with populated references.
      Transaction.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('product', 'name sku')
        .populate('roll',    'rollId')
        .populate('vendor',  'name')
        .lean(),
    ]);

    const rollStats = rollAgg[0] || {
      totalAvailableRolls : 0,
      totalAvailableMetres: 0,
      totalInventoryValue : 0,
    };

    res.json({
      success: true,
      data   : {
        totalProducts        : totalProducts,
        totalAvailableRolls  : rollStats.totalAvailableRolls,
        totalAvailableMetres : round2(rollStats.totalAvailableMetres),
        totalInventoryValue  : round2(rollStats.totalInventoryValue),
        lowStockProducts     : lowStockData,
        recentMovements      : recentMovements,
      },
    });
  } catch (err) { next(err); }
};
