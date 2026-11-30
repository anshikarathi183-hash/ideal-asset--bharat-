const Asset = require("../models/Asset");
const Booking = require("../models/Booking");
const AppError = require("../utils/AppError");
const { sanitizeUser } = require("./authController");

async function getUserDashboard(req, res, next) {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("asset", "title category images location pricing")
      .populate("institution", "name type verificationStatus")
      .sort({ createdAt: -1 });

    const pendingRequests = bookings.filter((b) => b.status === "pending");
    const approvedBookings = bookings.filter((b) => ["approved", "ongoing"].includes(b.status));
    const rejectedBookings = bookings.filter((b) => b.status === "rejected");
    const completedBookings = bookings.filter((b) => b.status === "completed");
    const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

    return res.json({
      success: true,
      profile: sanitizeUser(req.user),
      stats: {
        totalBookings: bookings.length,
        pendingCount: pendingRequests.length,
        approvedCount: approvedBookings.length,
        rejectedCount: rejectedBookings.length,
        completedCount: completedBookings.length,
        cancelledCount: cancelledBookings.length,
      },
      pendingRequests,
      approvedBookings,
      rejectedBookings,
      history: bookings,
    });
  } catch (error) {
    return next(error);
  }
}

async function getInstitutionDashboard(req, res, next) {
  try {
    if (!req.institution) {
      return next(new AppError("Institution profile not found for this account", 404));
    }

    const [assets, bookings] = await Promise.all([
      Asset.find({ institution: req.institution._id }).sort({ createdAt: -1 }),
      Booking.find({ institution: req.institution._id })
        .populate("asset", "title category images location pricing")
        .populate("user", "name email phone avatar")
        .sort({ createdAt: -1 }),
    ]);

    const pendingRequests = bookings.filter((b) => b.status === "pending");
    const approvedBookings = bookings.filter((b) => ["approved", "ongoing"].includes(b.status));
    const rejectedBookings = bookings.filter((b) => b.status === "rejected");
    const completedBookings = bookings.filter((b) => b.status === "completed");

    const totalEarnings = bookings
      .filter((b) => ["approved", "ongoing", "completed"].includes(b.status))
      .reduce((sum, b) => sum + (b.pricingSnapshot?.totalAmount || 0), 0);

    return res.json({
      success: true,
      institution: req.institution,
      stats: {
        totalAssets: assets.length,
        activeAssets: assets.filter((a) => a.isActive).length,
        totalBookings: bookings.length,
        pendingCount: pendingRequests.length,
        approvedCount: approvedBookings.length,
        rejectedCount: rejectedBookings.length,
        completedCount: completedBookings.length,
        totalEarnings,
      },
      assets,
      incomingRequests: pendingRequests,
      activeBookings: approvedBookings,
      allBookings: bookings,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getUserDashboard,
  getInstitutionDashboard,
};
