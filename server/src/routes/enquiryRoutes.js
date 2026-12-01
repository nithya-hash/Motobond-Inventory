const express  = require('express');
const { z }    = require('zod');
const ctrl     = require('../controllers/enquiryController');
const validate = require('../middleware/validate');

const router = express.Router();

// Simple in-memory per-IP rate limiter for public enquiry submissions (5 per 15 minutes).
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const rateBuckets = new Map();

function enquiryRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateBuckets.get(ip);

  if (!entry || now >= entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }

  if (entry.count >= MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.set('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      success: false,
      message: 'Too many enquiries submitted. Please wait 15 minutes and try again.',
    });
  }

  entry.count += 1;
  return next();
}

// Periodically prune expired IP buckets so memory stays bounded.
const pruneTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateBuckets.entries()) {
    if (now >= entry.resetAt) rateBuckets.delete(ip);
  }
}, WINDOW_MS);
if (typeof pruneTimer.unref === 'function') {
  pruneTimer.unref();
}

// Reject honeypot before Zod schema runs so bots get an immediate 400 rejection.
function rejectHoneypot(req, res, next) {
  const honeypot = req.body?.website ?? req.body?.honeypot;
  if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid enquiry submission',
    });
  }
  return next();
}

const createEnquirySchema = z.object({
  name    : z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Name is too long'),
  company : z.string().trim().min(2, 'Company name must be at least 2 characters').max(160, 'Company name is too long'),
  email   : z.string().trim().email('Please provide a valid email address').max(160, 'Email is too long'),
  phone   : z.string().trim().max(40, 'Phone number is too long').optional().or(z.literal('')),
  interest: z.string().trim().max(120, 'Tape interest is too long').optional().or(z.literal('')),
  message : z.string().trim().min(10, 'Message must be at least 10 characters').max(3000, 'Message is too long'),
});

const statusSchema = z.object({
  status: z.enum(['new', 'contacted', 'closed']),
});

router.post('/', enquiryRateLimit, rejectHoneypot, validate(createEnquirySchema), ctrl.createEnquiry);
router.get('/', ctrl.listEnquiries);
router.patch('/:id/status', validate(statusSchema), ctrl.updateEnquiryStatus);

module.exports = router;
