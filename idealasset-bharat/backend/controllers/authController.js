const User = require("../models/User");
const Institution = require("../models/Institution");
const AppError = require("../utils/AppError");
const { signAuthToken } = require("../utils/token");

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email || null,
    phone: user.phone || null,
    role: user.role,
    avatar: user.avatar,
    verified: user.verified,
    savedLocations: user.savedLocations || [],
    savedAssets: user.savedAssets || [],
    createdAt: user.createdAt,
  };
}

function buildAuthFilter(identifier, email, phone) {
  const raw = (identifier || email || phone || "").trim();
  if (!raw) {
    return null;
  }
  if (raw.includes("@")) {
    return { email: raw.toLowerCase() };
  }
  return { $or: [{ phone: raw }, { email: raw.toLowerCase() }] };
}

async function register(req, res, next) {
  try {
    const { name, email, phone, identifier, password, role, institutionName, institutionType, city } = req.body;

    let resolvedEmail = email ? email.trim().toLowerCase() : undefined;
    let resolvedPhone = phone ? phone.trim() : undefined;

    if (!resolvedEmail && !resolvedPhone && identifier) {
      const trimmed = identifier.trim();
      if (trimmed.includes("@")) {
        resolvedEmail = trimmed.toLowerCase();
      } else {
        resolvedPhone = trimmed;
      }
    }

    if (!resolvedEmail && !resolvedPhone) {
      return next(new AppError("Please provide an email address or phone number", 400));
    }

    const assignedRole = role === "institution" ? "institution" : "user";

    const existingQuery = [];
    if (resolvedEmail) existingQuery.push({ email: resolvedEmail });
    if (resolvedPhone) existingQuery.push({ phone: resolvedPhone });

    const existingUser = await User.findOne({ $or: existingQuery });
    if (existingUser) {
      return next(new AppError("An account with this email or phone number already exists", 409));
    }

    const user = await User.create({
      name: (name || "Ideal Asset User").trim(),
      email: resolvedEmail,
      phone: resolvedPhone,
      password,
      role: assignedRole,
    });

    let institution = null;
    if (assignedRole === "institution" && institutionName && city) {
      institution = await Institution.create({
        owner: user._id,
        name: institutionName.trim(),
        type: institutionType || "Other",
        email: resolvedEmail || `${user._id}@institution.local`,
        phone: resolvedPhone || "",
        address: { city: city.trim() },
      });
    }

    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      message: "Account registered successfully",
      token,
      user: sanitizeUser(user),
      institution,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { identifier, email, phone, password } = req.body;
    const filter = buildAuthFilter(identifier, email, phone);

    if (!filter) {
      return next(new AppError("Email or phone number is required", 400));
    }

    const user = await User.findOne(filter).select("+password");
    if (!user) {
      return next(new AppError("Invalid credentials", 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError("Invalid credentials", 401));
    }

    const institution =
      user.role === "institution" ? await Institution.findOne({ owner: user._id }) : null;
    const token = signAuthToken(user);

    return res.json({
      success: true,
      message: "Logged in successfully",
      token,
      user: sanitizeUser(user),
      institution,
    });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res) {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
    institution: req.institution || null,
  });
}

async function updateProfile(req, res, next) {
  try {
    const allowedFields = ["name", "email", "phone", "avatar", "savedLocations"];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.json({
      success: true,
      message: "Profile updated successfully",
      user: sanitizeUser(updatedUser),
    });
  } catch (error) {
    return next(error);
  }
}

async function toggleSavedAsset(req, res, next) {
  try {
    const { assetId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.savedAssets.some((id) => id.toString() === assetId);

    if (exists) {
      user.savedAssets = user.savedAssets.filter((id) => id.toString() !== assetId);
    } else {
      user.savedAssets.push(assetId);
    }

    await user.save();

    return res.json({
      success: true,
      saved: !exists,
      savedAssets: user.savedAssets,
    });
  } catch (error) {
    return next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(new AppError("Current password is incorrect", 401));
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    const token = signAuthToken(user);

    return res.json({
      success: true,
      message: "Password updated successfully",
      token,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  sanitizeUser,
  register,
  login,
  logout,
  getMe,
  updateProfile,
  toggleSavedAsset,
  changePassword,
};
