/**
 * validate(schema)
 * Express middleware factory. Parses req.body through a Zod schema;
 * throws if invalid so the central error handler catches it.
 */
module.exports = function validate(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      next(err); // ZodError → errorHandler → 400
    }
  };
};
