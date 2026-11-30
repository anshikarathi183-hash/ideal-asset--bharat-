const Asset = require("../models/Asset");
const Booking = require("../models/Booking");
const Institution = require("../models/Institution");
const AppError = require("../utils/AppError");

const TAB_TO_STATUSES = {
  upcoming: ["pending", "approved"],
  ongoing: ["ongoing"],
  completed: ["completed"],
  cancelled: ["cancelled", "rejected"],
};

async function findConflictingBooking(assetId, startDate, endDate, excludeBookingId = null) {
  const query = {
    asset: assetId,
    status: { $in: ["approved", "ongoing"] },
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  return Booking.findOne(query);
}

function hasBlockedWindow(asset, startDate, endDate) {
  return (asset.unavailableDates || []).some(
    (win) => new Date(win.startDate) < endDate && new Date(win.endDate) > startDate
  );
}

function computePricing(asset, startDate, endDate) {
  const diffMs = endDate.getTime() - startDate.getTime();
  const unit = asset.pricing.unit === "day" ? "day" : "hour";
  const unitMs = unit === "day" ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
  const durationCount = Math.max(1, Math.ceil(diffMs / unitMs));

  const minDuration = asset.bookingConditions?.minDuration || 1;
  const maxDuration = asset.bookingConditions?.maxDuration || 365;
  if (durationCount < minDuration || durationCount > maxDuration) {
    throw new AppError(
      `Booking duration must be between ${minDuration} and ${maxDuration} ${unit}(s)`,
      400
    );
  }

  const unitRate = asset.pricing.amount;
  const subtotal = unitRate * durationCount;
  const serviceFee = asset.pricing.serviceFee || 0;
  const discount = asset.pricing.discount || 0;
  const totalAmount = Math.max(0, subtotal + serviceFee - discount);

  return {
    durationCount,
    durationUnit: unit,
    pricingSnapshot: {
      unitRate,
      durationCount,
      subtotal,
      serviceFee,
      discount,
      totalAmount,
    },
  };
}

function assertInstitutionAccess(booking, user) {
  if (user.role === "admin") return;
  if (!booking.institution || !booking.institution.owner) {
    throw new AppError("Institution authorization failed", 403);
  }
  if (!booking.institution.owner.equals(user._id)) {
    throw new AppError("You do not have permission to manage this booking", 403);
  }
}

async function createBooking(req, res, next) {
  try {
    const { assetId, startDate: rawStart, endDate: rawEnd, purpose, attendees } = req.body;

    const startDate = new Date(rawStart);
    const endDate = new Date(rawEnd);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return next(new AppError("Please provide valid startDate and endDate (endDate must be after startDate)", 400));
    }

    const asset = await Asset.findById(assetId);
    if (!asset || !asset.isActive) {
      return next(new AppError("Asset not found or currently inactive", 404));
    }

    if (["Maintenance", "Unavailable"].includes(asset.availabilityStatus)) {
      return next(new AppError(`Asset is currently marked as ${asset.availabilityStatus}`, 409));
    }

    if (asset.owner.equals(req.user._id)) {
      return next(new AppError("You cannot book an asset owned by your own account", 400));
    }

    if (hasBlockedWindow(asset, startDate, endDate)) {
      return next(new AppError("Selected dates fall within an unavailable maintenance window", 409));
    }

    const conflict = await findConflictingBooking(asset._id, startDate, endDate);
    if (conflict) {
      return next(new AppError("This asset is already booked during the requested time slot", 409));
    }

    const { durationCount, durationUnit, pricingSnapshot } = computePricing(asset, startDate, endDate);

    const booking = await Booking.create({
      asset: asset._id,
      user: req.user._id,
      institution: asset.institution,
      startDate,
      endDate,
      durationCount,
      durationUnit,
      purpose: purpose || "",
      attendees: attendees ? Number(attendees) : 1,
      pricingSnapshot,
      status: "pending",
      paymentStatus: "held",
    });

    const populated = await Booking.findById(booking._id)
      .populate("asset", "title category images location pricing")
      .populate("institution", "name type verificationStatus address");

    return res.status(201).json({
      success: true,
      message: "Booking request submitted successfully",
      booking: populated,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const { status, tab } = req.query;
    const filter = { user: req.user._id };

    if (status) {
      filter.status = status;
    } else if (tab && TAB_TO_STATUSES[tab]) {
      filter.status = { $in: TAB_TO_STATUSES[tab] };
    }

    const bookings = await Booking.find(filter)
      .populate("asset", "title category images location pricing")
      .populate("institution", "name type verificationStatus")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return next(error);
  }
}

async function getInstitutionBookings(req, res, next) {
  try {
    if (!req.institution && req.user.role !== "admin") {
      return next(new AppError("Institution profile not found", 404));
    }

    const filter = req.user.role === "admin" ? {} : { institution: req.institution._id };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const bookings = await Booking.find(filter)
      .populate("asset", "title category images location pricing")
      .populate("user", "name email phone avatar")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return next(error);
  }
}

async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("asset", "title category images location pricing")
      .populate("user", "name email phone avatar")
      .populate("institution", "name type verificationStatus owner address");

    if (!booking) {
      return next(new AppError("Booking not found", 404));
    }

    const isBooker = booking.user._id.equals(req.user._id);
    const isInstitutionOwner = booking.institution?.owner?.equals(req.user._id);
    if (!isBooker && !isInstitutionOwner && req.user.role !== "admin") {
      return next(new AppError("You do not have permission to view this booking", 403));
    }

    return res.json({
      success: true,
      booking,
    });
  } catch (error) {
    return next(error);
  }
}

async function approveBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate("institution", "owner").populate("asset");
    if (!booking) {
      return next(new AppError("Booking not found", 404));
    }
    assertInstitutionAccess(booking, req.user);

    if (booking.status !== "pending") {
      return next(new AppError(`Cannot approve a booking with status '${booking.status}'`, 400));
    }

    if (booking.asset && hasBlockedWindow(booking.asset, booking.startDate, booking.endDate)) {
      return next(new AppError("Asset is blocked for maintenance during these dates", 409));
    }

    const conflict = await findConflictingBooking(
      booking.asset._id,
      booking.startDate,
      booking.endDate,
      booking._id
    );
    if (conflict) {
      return next(
        new AppError("Cannot approve: another booking is already approved for this time slot", 409)
      );
    }

    booking.status = "approved";
    booking.institutionNotes = req.body.institutionNotes || "";
    booking.reviewedBy = req.user._id;
    booking.reviewedAt = new Date();
    await booking.save();

    return res.json({
      success: true,
      message: "Booking approved successfully",
      booking,
    });
  } catch (error) {
    return next(error);
  }
}

async function rejectBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate("institution", "owner");
    if (!booking) {
      return next(new AppError("Booking not found", 404));
    }
    assertInstitutionAccess(booking, req.user);

    if (booking.status !== "pending") {
      return next(new AppError(`Cannot reject a booking with status '${booking.status}'`, 400));
    }

    booking.status = "rejected";
    booking.paymentStatus = "refunded";
    booking.institutionNotes = req.body.institutionNotes || "";
    booking.reviewedBy = req.user._id;
    booking.reviewedAt = new Date();
    await booking.save();

    return res.json({
      success: true,
      message: "Booking request rejected",
      booking,
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate("institution", "owner");
    if (!booking) {
      return next(new AppError("Booking not found", 404));
    }

    const isBooker = booking.user.equals(req.user._id);
    const isInstitutionOwner = booking.institution?.owner?.equals(req.user._id);
    if (!isBooker && !isInstitutionOwner && req.user.role !== "admin") {
      return next(new AppError("You do not have permission to cancel this booking", 403));
    }

    if (!["pending", "approved"].includes(booking.status)) {
      return next(new AppError(`Cannot cancel a booking with status '${booking.status}'`, 400));
    }

    booking.status = "cancelled";
    booking.paymentStatus = "refunded";
    booking.cancelledAt = new Date();
    booking.cancellationReason = req.body.reason || "";
    await booking.save();

    return res.json({
      success: true,
      message: "Booking cancelled successfully",
      booking,
    });
  } catch (error) {
    return next(error);
  }
}

async function completeBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate("institution", "owner");
    if (!booking) {
      return next(new AppError("Booking not found", 404));
    }
    assertInstitutionAccess(booking, req.user);

    if (!["approved", "ongoing"].includes(booking.status)) {
      return next(new AppError(`Cannot complete a booking with status '${booking.status}'`, 400));
    }

    booking.status = "completed";
    booking.paymentStatus = "paid";
    await booking.save();

    await Institution.findByIdAndUpdate(booking.institution._id, {
      $inc: { totalRentals: 1 },
    });

    return res.json({
      success: true,
      message: "Booking marked as completed",
      booking,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createBooking,
  getMyBookings,
  getInstitutionBookings,
  getBookingById,
  approveBooking,
  rejectBooking,
  cancelBooking,
  completeBooking,
};
