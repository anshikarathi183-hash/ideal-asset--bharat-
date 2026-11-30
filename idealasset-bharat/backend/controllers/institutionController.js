const User = require("../models/User");
const Institution = require("../models/Institution");
const Asset = require("../models/Asset");
const AppError = require("../utils/AppError");
const { signAuthToken } = require("../utils/token");
const { sanitizeUser } = require("./authController");

async function registerInstitution(req, res, next) {
  try {
    const {
      ownerName,
      name,
      type,
      email,
      phone,
      password,
      address,
      city,
      state,
      area,
      street,
      pincode,
      description,
      logo,
    } = req.body;

    const normalizedEmail = (email || "").trim().toLowerCase();
    const resolvedAddress = {
      street: address?.street || street || "",
      area: address?.area || area || "",
      city: (address?.city || city || "").trim(),
      state: address?.state || state || "",
      pincode: address?.pincode || pincode || "",
    };

    if (!resolvedAddress.city) {
      return next(new AppError("Institution city is required", 400));
    }

    let user = req.user || null;

    if (user) {
      const existingInstitution = await Institution.findOne({ owner: user._id });
      if (existingInstitution) {
        return next(new AppError("An institution profile already exists for this account", 409));
      }
      if (user.role !== "institution") {
        user.role = "institution";
        await user.save();
      }
    } else {
      if (!password) {
        return next(new AppError("Password is required for institution registration", 400));
      }
      const existingUser = await User.findOne({
        $or: [
          { email: normalizedEmail },
          ...(phone ? [{ phone: phone.trim() }] : []),
        ],
      });
      if (existingUser) {
        return next(new AppError("An account with this email or phone already exists", 409));
      }

      user = await User.create({
        name: (ownerName || name).trim(),
        email: normalizedEmail,
        phone: phone ? phone.trim() : undefined,
        password,
        role: "institution",
      });
    }

    const institution = await Institution.create({
      owner: user._id,
      name: name.trim(),
      type: type || "Other",
      email: normalizedEmail,
      phone: phone ? phone.trim() : user.phone || "",
      address: resolvedAddress,
      description: description || "",
      logo: logo || "",
    });

    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      message: "Institution registered successfully",
      token,
      user: sanitizeUser(user),
      institution,
    });
  } catch (error) {
    return next(error);
  }
}

async function loginInstitution(req, res, next) {
  try {
    const { identifier, email, phone, password } = req.body;
    const raw = (identifier || email || phone || "").trim();
    if (!raw) {
      return next(new AppError("Email or phone is required", 400));
    }

    const query = raw.includes("@")
      ? { email: raw.toLowerCase() }
      : { $or: [{ phone: raw }, { email: raw.toLowerCase() }] };

    const user = await User.findOne(query).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError("Invalid credentials", 401));
    }

    if (user.role !== "institution" && user.role !== "admin") {
      return next(new AppError("This account is not registered as an institution", 403));
    }

    const institution = await Institution.findOne({ owner: user._id });
    if (!institution) {
      return next(new AppError("Institution profile not found for this account", 404));
    }

    const token = signAuthToken(user);

    return res.json({
      success: true,
      message: "Institution login successful",
      token,
      user: sanitizeUser(user),
      institution,
    });
  } catch (error) {
    return next(error);
  }
}

async function listInstitutions(req, res, next) {
  try {
    const { city, type, verificationStatus } = req.query;
    const filter = {};
    if (city) filter["address.city"] = new RegExp(city.trim(), "i");
    if (type) filter.type = type;
    if (verificationStatus) filter.verificationStatus = verificationStatus;

    const institutions = await Institution.find(filter)
      .populate("owner", "name avatar verified")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: institutions.length,
      institutions,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyInstitution(req, res, next) {
  if (!req.institution) {
    return next(new AppError("Institution profile not found. Please register your institution.", 404));
  }

  return res.json({
    success: true,
    institution: req.institution,
  });
}

async function updateMyInstitution(req, res, next) {
  try {
    if (!req.institution) {
      return next(new AppError("Institution profile not found", 404));
    }

    const allowedFields = ["name", "type", "email", "phone", "address", "description", "logo", "documents"];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const institution = await Institution.findByIdAndUpdate(req.institution._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.json({
      success: true,
      message: "Institution profile updated successfully",
      institution,
    });
  } catch (error) {
    return next(error);
  }
}

async function getInstitutionById(req, res, next) {
  try {
    const institution = await Institution.findById(req.params.id).populate("owner", "name avatar verified createdAt");
    if (!institution) {
      return next(new AppError("Institution not found", 404));
    }

    const assets = await Asset.find({ institution: institution._id, isActive: true }).sort({ createdAt: -1 });

    return res.json({
      success: true,
      institution,
      assets,
    });
  } catch (error) {
    return next(error);
  }
}

async function verifyInstitution(req, res, next) {
  try {
    const { verificationStatus } = req.body;
    if (!["pending", "verified", "rejected"].includes(verificationStatus)) {
      return next(new AppError("Invalid verification status", 400));
    }

    const institution = await Institution.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus,
        verifiedAt: verificationStatus === "verified" ? new Date() : null,
      },
      { new: true }
    );

    if (!institution) {
      return next(new AppError("Institution not found", 404));
    }

    return res.json({
      success: true,
      message: `Institution marked as ${verificationStatus}`,
      institution,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  registerInstitution,
  loginInstitution,
  listInstitutions,
  getMyInstitution,
  updateMyInstitution,
  getInstitutionById,
  verifyInstitution,
};
