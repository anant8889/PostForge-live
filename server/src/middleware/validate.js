const { validationResult } = require('express-validator');
const { ApiError } = require('./errorHandler');

// Runs after an array of express-validator checks; collects errors into
// a single 400 response instead of letting bad input hit the DB layer.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = {};
  result.array().forEach((e) => {
    details[e.path] = e.msg;
  });
  next(new ApiError(400, 'Validation failed', details));
}

module.exports = validate;
