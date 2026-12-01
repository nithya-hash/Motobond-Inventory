/**
 * validate(schema)
 * Express middleware factory. Parses req.body through a Zod schema;
 * throws if invalid so the central error handler catches it.
 */
module.exports = function validate(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req.body);
      req.body = parsed;
      req.validated = parsed;
      next();
    } catch (err) {
      next(err); // ZodError → errorHandler → 400
    }
  };
};
