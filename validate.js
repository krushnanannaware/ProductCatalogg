/**
 * validate — Wraps a Joi schema and validates req.body.
 * Returns 422 with structured error messages on failure.
 *
 * Usage: router.post('/route', validate(schema), handler)
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,   // Collect ALL errors, not just the first
    stripUnknown: true,  // Remove fields not in the schema
    convert: true,       // Coerce types (e.g., string "5" → number 5)
  });

  if (error) {
    const errors = error.details.map((detail) => ({
      field: detail.path.join('.'),
      message: detail.message.replace(/['"]/g, ''),
    }));

    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  // Replace req.body with the sanitized & coerced value
  req.body = value;
  next();
};

module.exports = validate;
