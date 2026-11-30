const User = require("../models/User");
const Institution = require("../models/Institution");
const AppError = require("../utils/AppError");
const { verifyAuthToken } = require("../utils/token");

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

async function resolveAuthenticatedUser(token) {
  const decoded = verifyAuthToken(token);
  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError("User account no longer exists", 401);
  }
  if ((user.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
    throw new AppError("Session has expired. Please log in again.", 401);
  }
  return user;
}

async function protect(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError("Authentication required. Please log in.", 401));
    }

    const user = await resolveAuthenticatedUser(token);
    req.user = user;

    if (user.role === "institution") {
      req.institution = await Institution.findOne({ owner: user._id });
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

async function optionalProtect(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next();
    }
    req.user = await resolveAuthenticatedUser(token);
    if (req.user.role === "institution") {
      req.institution = await Institution.findOne({ owner: req.user._id });
    }
    return next();
  } catch {
    return next();
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action", 403));
    }
    return next();
  };
}

module.exports = {
  protect,
  optionalProtect,
  authorize,
};
