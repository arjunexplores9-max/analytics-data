

const errorHandler = (err, req, res, next) => {
  console.error("❌ Global Error Handler:", err.stack || err.message || err);

  // Defaults
  let status = 500;
  let code = "GENERAL_ERROR";

  // ✅ Mongoose validation
  if (err.name === "ValidationError") {
    status = 400;
    code = "VALIDATION_ERROR";
    return res.status(status).json({ success: false, code, message: err.message });
  }

  // ✅ Mongo duplicate key
  if (err.code === 11000) {
    status = 409;
    code = "DUPLICATE_FIELD";
    return res.status(status).json({ success: false, code });
  }

  // Fallback
  return res.status(status).json({ success: false, code });
};

module.exports = errorHandler;
