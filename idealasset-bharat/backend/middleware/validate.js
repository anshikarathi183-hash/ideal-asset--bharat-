const { validationResult } = require("express-validator");

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  const formatted = errors.array().map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return res.status(400).json({
    success: false,
    message: formatted[0].message,
    errors: formatted,
  });
}

module.exports = handleValidation;
