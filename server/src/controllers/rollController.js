const Roll        = require('../models/Roll');
const Transaction = require('../models/Transaction');
const stockService = require('../services/stockService');
const { z }        = require('zod');
const { appError, escapeRegex, parsePagination, isValidObjectId, round2 } = require('../middleware/helpers');

// ── GET /api/rolls ───────────────────────────────────────────────
exports.listRolls = async (req, res, next) => {
  try {
    const { product, vendor, status, search } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    filter.status = status || 'available';
    if (product) {
      if (!isValidObjectId(product)) throw appError('Invalid product ID', 400);
      filter.product = product;
    }
    if (vendor) {
      if (!isValidObjectId(vendor)) throw appError('Invalid vendor ID', 400);
      filter.vendor = vendor;
    }
    if (search) {
      filter.rollId = new RegExp(escapeRegex(search), 'i');
    }

    const [total, rolls] = await Promise.all([
      Roll.countDocuments(filter),
      Roll.find(filter)
        .populate('product', 'name sku')
        .populate('vendor',  'name')
        .sort({ purchaseDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      success: true,
      data   : rolls,
      meta   : { total, page, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
};

// ── GET /api/rolls/:rollId ────────────────────────────────────────
exports.getRoll = async (req, res, next) => {
  try {
    const roll = await Roll.findOne({ rollId: req.params.rollId })
      .populate('product',  'name sku category')
      .populate('vendor',   'name')
      .populate('purchase', 'invoiceNumber purchaseDate')
      .lean();
    if (!roll) throw appError(`Roll ${req.params.rollId} not found`, 404);

    // Transaction history for this roll, newest first.
    const history = await Transaction.find({ roll: roll._id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { ...roll, history } });
  } catch (err) { next(err); }
};

// ── POST /api/stock/receive ──────────────────────────────────────
exports.receiveStock = async (req, res, next) => {
  try {
    const schema = z.object({
      vendorId     : z.string().min(1, 'vendorId is required'),
      invoiceNumber: z.string().min(1, 'Invoice number is required'),
      purchaseDate : z.string().optional().transform(v => v ? new Date(v) : new Date())
                      .refine(d => d <= new Date(), { message: 'Purchase date cannot be in the future' }),
      notes        : z.string().optional(),
      items: z.array(z.object({
        productId    : z.string().min(1),
        rollCount    : z.number().int().min(1).max(500),
        lengthPerRoll: z.number().positive(),
        pricePerRoll : z.number().min(0).optional(),
        batchNo      : z.string().optional(),
      })).min(1, 'At least one item is required'),
    });

    const body   = schema.parse(req.body);
    const result = await stockService.receiveStock(body);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
};

// ── POST /api/rolls/:rollId/cut ───────────────────────────────────
exports.cutRoll = async (req, res, next) => {
  try {
    const schema = z.object({
      lengthMetres: z
        .number({ required_error: 'lengthMetres is required' })
        .refine(v => Number.isFinite(v) && round2(v) >= 0.01, {
          message: 'Cut length must be at least 0.01 m',
        }),
      notes       : z.string().optional(),
    });
    const body   = schema.parse(req.body);
    const result = await stockService.cutRoll({ rollId: req.params.rollId, ...body });
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

// ── POST /api/rolls/:rollId/adjust ───────────────────────────────
exports.adjustRoll = async (req, res, next) => {
  try {
    const schema = z.object({
      newLength: z.number({ required_error: 'newLength is required' }).min(0),
      reason   : z.string().min(1, 'Reason is required'),
    });
    const body   = schema.parse(req.body);
    const result = await stockService.adjustRoll({ rollId: req.params.rollId, ...body });
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

// ── POST /api/rolls/:rollId/damage ───────────────────────────────
exports.markDamaged = async (req, res, next) => {
  try {
    const schema = z.object({
      reason: z.string().min(1, 'Reason is required'),
    });
    const body   = schema.parse(req.body);
    const result = await stockService.markDamaged({ rollId: req.params.rollId, ...body });
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};
