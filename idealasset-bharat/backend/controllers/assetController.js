const Asset = require("../models/Asset");
const Booking = require("../models/Booking");
const AppError = require("../utils/AppError");

const CATEGORY_ALIASES = {
  Classrooms: "Classroom",
  Libraries: "Library",
  "Science Labs": "Science Lab",
  Laboratories: "Science Lab",
  Auditoriums: "Auditorium",
  "Sports Grounds": "Sports Ground",
  "Sports Facilities": "Sports Ground",
  "Community Halls": "Community Hall",
  "Conference Halls": "Conference Hall",
};

const SPACE_CATEGORIES = [
  "Classroom",
  "Library",
  "Science Lab",
  "Auditorium",
  "Sports Ground",
  "Community Hall",
  "Conference Hall",
  "Workspace",
];

function parseListField(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fallback to comma-separated text
    }
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function parseJsonObject(value, fallback = {}) {
  if (!value) return fallback;
  if (typeof value === "object") return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function buildAssetPayload(body, files) {
  const locationObj = parseJsonObject(body.location);
  const pricingObj = parseJsonObject(body.pricing);
  const conditionsObj = parseJsonObject(body.bookingConditions);

  const uploadedPaths = (files || []).map((file) => `/uploads/assets/${file.filename}`);
  const bodyImages = parseListField(body.images);
  const combinedImages = [...bodyImages, ...uploadedPaths];

  const payload = {
    title: body.title,
    category: CATEGORY_ALIASES[body.category] || body.category,
    description: body.description,
    facilities: parseListField(body.facilities),
    capacity: body.capacity !== undefined ? Number(body.capacity) : undefined,
    availabilityStatus: body.availabilityStatus,
    isActive: body.isActive !== undefined ? body.isActive === true || body.isActive === "true" : undefined,
    location: {
      address: locationObj.address ?? body.address ?? "",
      area: locationObj.area ?? body.area ?? "",
      city: locationObj.city ?? body.city ?? "",
      state: locationObj.state ?? body.state ?? "",
      pincode: locationObj.pincode ?? body.pincode ?? "",
      displayLocation: locationObj.displayLocation ?? body.displayLocation ?? "",
    },
    pricing: {
      amount: pricingObj.amount !== undefined ? Number(pricingObj.amount) : Number(body.price ?? body.amount),
      unit: pricingObj.unit || body.unit || "hour",
      serviceFee:
        pricingObj.serviceFee !== undefined ? Number(pricingObj.serviceFee) : Number(body.serviceFee || 0),
      discount: pricingObj.discount !== undefined ? Number(pricingObj.discount) : Number(body.discount || 0),
    },
    bookingConditions: {
      minDuration:
        conditionsObj.minDuration !== undefined ? Number(conditionsObj.minDuration) : Number(body.minDuration || 1),
      maxDuration:
        conditionsObj.maxDuration !== undefined ? Number(conditionsObj.maxDuration) : Number(body.maxDuration || 30),
      operatingHours: conditionsObj.operatingHours || body.operatingHours || "8:00 AM - 8:00 PM",
      rules: parseListField(conditionsObj.rules || body.rules),
      instantBook: Boolean(conditionsObj.instantBook ?? (body.instantBook === "true" || body.instantBook === true)),
    },
  };

  if (combinedImages.length > 0) {
    payload.images = combinedImages;
  }

  return payload;
}

function assertAssetOwner(asset, user) {
  if (user.role === "admin") return;
  if (!asset.owner.equals(user._id)) {
    throw new AppError("You do not have permission to modify this asset", 403);
  }
}

async function listAssets(req, res, next) {
  try {
    const {
      search,
      category,
      city,
      minPrice,
      maxPrice,
      availableOnly,
      institutionId,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = { isActive: true };

    if (institutionId) {
      filter.institution = institutionId;
    }

    if (category && category !== "All") {
      if (category === "Spaces") {
        filter.category = { $in: SPACE_CATEGORIES };
      } else {
        filter.category = CATEGORY_ALIASES[category] || category;
      }
    }

    if (city) {
      const cityRegex = new RegExp(city.split(",")[0].trim(), "i");
      filter.$or = [{ "location.city": cityRegex }, { "location.displayLocation": cityRegex }];
    }

    if (availableOnly === "true") {
      filter.availabilityStatus = { $in: ["Available Now", "Available Tomorrow"] };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter["pricing.amount"] = {};
      if (minPrice !== undefined) filter["pricing.amount"].$gte = Number(minPrice);
      if (maxPrice !== undefined) filter["pricing.amount"].$lte = Number(maxPrice);
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      const searchConditions = [
        { title: searchRegex },
        { description: searchRegex },
        { category: searchRegex },
        { "location.displayLocation": searchRegex },
        { "location.city": searchRegex },
        { "location.area": searchRegex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));

    const [assets, total] = await Promise.all([
      Asset.find(filter)
        .populate("institution", "name type verificationStatus rating totalRentals address")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Asset.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      assets,
    });
  } catch (error) {
    return next(error);
  }
}

async function getCategorySummary(req, res, next) {
  try {
    const summary = await Asset.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    return res.json({
      success: true,
      categories: summary.map((item) => ({ category: item._id, count: item.count })),
    });
  } catch (error) {
    return next(error);
  }
}

async function getAssetById(req, res, next) {
  try {
    const asset = await Asset.findById(req.params.id)
      .populate("institution", "name type verificationStatus rating totalRentals address description")
      .populate("owner", "name avatar verified createdAt");

    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }

    const bookedSlots = await Booking.find({
      asset: asset._id,
      status: { $in: ["approved", "ongoing"] },
      endDate: { $gte: new Date() },
    })
      .select("startDate endDate status")
      .sort({ startDate: 1 })
      .limit(20);

    return res.json({
      success: true,
      asset,
      bookedSlots,
    });
  } catch (error) {
    return next(error);
  }
}

async function createAsset(req, res, next) {
  try {
    if (!req.institution && req.user.role !== "admin") {
      return next(new AppError("Please complete your institution profile before listing assets", 400));
    }

    const payload = buildAssetPayload(req.body, req.files);
    const asset = await Asset.create({
      ...payload,
      institution: req.institution ? req.institution._id : req.body.institutionId,
      owner: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Asset created successfully",
      asset,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAsset(req, res, next) {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }
    assertAssetOwner(asset, req.user);

    const payload = buildAssetPayload(req.body, req.files);

    if (payload.title !== undefined) asset.title = payload.title;
    if (payload.category !== undefined) asset.category = payload.category;
    if (payload.description !== undefined) asset.description = payload.description;
    if (req.body.facilities !== undefined) asset.facilities = payload.facilities;
    if (payload.capacity !== undefined && !Number.isNaN(payload.capacity)) asset.capacity = payload.capacity;
    if (payload.availabilityStatus !== undefined) asset.availabilityStatus = payload.availabilityStatus;
    if (payload.isActive !== undefined) asset.isActive = payload.isActive;

    if (req.body.location || req.body.city || req.body.area || req.body.address) {
      asset.location = {
        ...asset.location.toObject(),
        ...Object.fromEntries(Object.entries(payload.location).filter(([, v]) => v !== "")),
      };
      if (!req.body.displayLocation && !req.body.location?.displayLocation) {
        asset.location.displayLocation = [asset.location.area, asset.location.city].filter(Boolean).join(", ");
      }
    }

    if (req.body.pricing || req.body.price !== undefined || req.body.amount !== undefined || req.body.unit) {
      asset.pricing = {
        amount: !Number.isNaN(payload.pricing.amount) ? payload.pricing.amount : asset.pricing.amount,
        unit: payload.pricing.unit || asset.pricing.unit,
        serviceFee: !Number.isNaN(payload.pricing.serviceFee) ? payload.pricing.serviceFee : asset.pricing.serviceFee,
        discount: !Number.isNaN(payload.pricing.discount) ? payload.pricing.discount : asset.pricing.discount,
      };
    }

    if (req.body.bookingConditions || req.body.operatingHours || req.body.rules) {
      asset.bookingConditions = {
        ...asset.bookingConditions.toObject(),
        ...payload.bookingConditions,
      };
    }

    if (payload.images && payload.images.length > 0) {
      asset.images = payload.images;
    }

    await asset.save();

    return res.json({
      success: true,
      message: "Asset updated successfully",
      asset,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAssetAvailability(req, res, next) {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }
    assertAssetOwner(asset, req.user);

    const { availabilityStatus, isActive, unavailableDates, addBlockedWindow, removeBlockedWindowId } = req.body;

    if (availabilityStatus !== undefined) asset.availabilityStatus = availabilityStatus;
    if (isActive !== undefined) asset.isActive = Boolean(isActive);
    if (Array.isArray(unavailableDates)) asset.unavailableDates = unavailableDates;

    if (addBlockedWindow?.startDate && addBlockedWindow?.endDate) {
      const start = new Date(addBlockedWindow.startDate);
      const end = new Date(addBlockedWindow.endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return next(new AppError("Blocked window must have valid startDate and endDate", 400));
      }
      asset.unavailableDates.push({
        startDate: start,
        endDate: end,
        reason: addBlockedWindow.reason || "Blocked by institution",
      });
    }

    if (removeBlockedWindowId) {
      asset.unavailableDates = asset.unavailableDates.filter(
        (win) => win._id.toString() !== removeBlockedWindowId
      );
    }

    await asset.save();

    return res.json({
      success: true,
      message: "Asset availability updated",
      asset,
    });
  } catch (error) {
    return next(error);
  }
}

async function uploadImages(req, res, next) {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }
    assertAssetOwner(asset, req.user);

    if (!req.files || req.files.length === 0) {
      return next(new AppError("Please attach at least one image file", 400));
    }

    const uploadedPaths = req.files.map((file) => `/uploads/assets/${file.filename}`);
    asset.images.push(...uploadedPaths);
    await asset.save();

    return res.json({
      success: true,
      message: "Images uploaded successfully",
      images: asset.images,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteAsset(req, res, next) {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }
    assertAssetOwner(asset, req.user);

    const activeBooking = await Booking.findOne({
      asset: asset._id,
      status: { $in: ["approved", "ongoing"] },
      endDate: { $gte: new Date() },
    });

    if (activeBooking) {
      return next(
        new AppError("Cannot delete an asset with active or upcoming approved bookings", 409)
      );
    }

    await asset.deleteOne();

    return res.json({
      success: true,
      message: "Asset deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listAssets,
  getCategorySummary,
  getAssetById,
  createAsset,
  updateAsset,
  updateAssetAvailability,
  uploadImages,
  deleteAsset,
};
