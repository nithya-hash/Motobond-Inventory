/**
 * appError(message, status)
 * Creates a lightweight Error with an HTTP status so the central
 * error handler can distinguish business-rule failures from crashes.
 */
function appError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/**
 * escapeRegex(str)
 * Escapes user input before using it in a RegExp, preventing injection.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * round2(n) – round to 2 decimal places to avoid float drift.
 */
function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * parsePagination(query, maxLimit=100)
 * Returns { page, limit, skip } validated from query string.
 */
function parsePagination(query, maxLimit = 100) {
  const page  = Math.max(1, parseInt(query.page,  10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

/**
 * isValidObjectId(id) – thin wrapper around mongoose.isValidObjectId.
 */
const mongoose = require('mongoose');
function isValidObjectId(id) {
  return mongoose.isValidObjectId(id);
}

module.exports = { appError, escapeRegex, round2, parsePagination, isValidObjectId };
