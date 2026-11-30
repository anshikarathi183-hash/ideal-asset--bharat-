const express = require("express");
const { body, param } = require("express-validator");
const bookingController = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/auth");
const handleValidation = require("../middleware/validate");

const router = express.Router();

router.post(
  "/",
  protect,
  [
    body("assetId").isMongoId().withMessage("Valid assetId is required"),
    body("startDate").isISO8601().withMessage("Valid startDate is required"),
    body("endDate").isISO8601().withMessage("Valid endDate is required"),
    body("attendees").optional().isInt({ min: 1 }).withMessage("Attendees must be at least 1"),
  ],
  handleValidation,
  bookingController.createBooking
);

router.get("/my", protect, bookingController.getMyBookings);

router.get(
  "/institution",
  protect,
  authorize("institution", "admin"),
  bookingController.getInstitutionBookings
);

router.get(
  "/:id",
  protect,
  [param("id").isMongoId().withMessage("Invalid booking identifier")],
  handleValidation,
  bookingController.getBookingById
);

router.patch(
  "/:id/approve",
  protect,
  authorize("institution", "admin"),
  [param("id").isMongoId().withMessage("Invalid booking identifier")],
  handleValidation,
  bookingController.approveBooking
);

router.patch(
  "/:id/reject",
  protect,
  authorize("institution", "admin"),
  [param("id").isMongoId().withMessage("Invalid booking identifier")],
  handleValidation,
  bookingController.rejectBooking
);

router.patch(
  "/:id/cancel",
  protect,
  [param("id").isMongoId().withMessage("Invalid booking identifier")],
  handleValidation,
  bookingController.cancelBooking
);

router.patch(
  "/:id/complete",
  protect,
  authorize("institution", "admin"),
  [param("id").isMongoId().withMessage("Invalid booking identifier")],
  handleValidation,
  bookingController.completeBooking
);

module.exports = router;
