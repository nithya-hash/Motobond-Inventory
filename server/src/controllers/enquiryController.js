const Enquiry = require('../models/Enquiry');
const { appError, escapeRegex, parsePagination, isValidObjectId } = require('../middleware/helpers');

const VALID_STATUSES = ['new', 'contacted', 'closed'];

// ── POST /api/enquiries ──────────────────────────────────────────
exports.createEnquiry = async (req, res, next) => {
  try {
    // Reject automated submissions that fill the hidden honeypot field.
    const honeypot = req.body.website ?? req.body.honeypot ?? '';
    if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
      throw appError('Invalid enquiry submission', 400);
    }

    const { name, company, email, phone, interest, message } = req.validated;

    const enquiry = await Enquiry.create({
      name,
      company,
      email,
      phone   : phone || undefined,
      interest: interest || undefined,
      message,
      status  : 'new',
    });

    res.status(201).json({ success: true, data: enquiry });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/enquiries ───────────────────────────────────────────
// List enquiries with optional status & search filters, newest first.
exports.listEnquiries = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    if (status && status !== 'all') {
      if (!VALID_STATUSES.includes(status)) {
        throw appError('Invalid status filter; expected new, contacted, closed, or all', 400);
      }
      filter.status = status;
    }

    if (search && String(search).trim()) {
      const re = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name    : re },
        { company : re },
        { email   : re },
        { interest: re },
        { message : re },
      ];
    }

    const [total, newCount, enquiries] = await Promise.all([
      Enquiry.countDocuments(filter),
      Enquiry.countDocuments({ status: 'new' }),
      Enquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      success: true,
      data   : enquiries,
      meta   : {
        total,
        page,
        pages: Math.ceil(total / limit),
        newCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/enquiries/:id/status ──────────────────────────────
exports.updateEnquiryStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      throw appError('Invalid enquiry ID', 400);
    }

    const { status } = req.validated;
    const enquiry = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true }
    ).lean();

    if (!enquiry) {
      throw appError('Enquiry not found', 404);
    }

    res.json({ success: true, data: enquiry });
  } catch (err) {
    next(err);
  }
};
