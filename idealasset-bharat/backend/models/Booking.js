const mongoose = require("mongoose");
const crypto = require("crypto");

const BOOKING_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "ongoing",
  "completed",
  "cancelled",
];

const PAYMENT_STATUSES = ["unpaid", "held", "paid", "refunded"];

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      index: true,
    },
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Asset",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, "Start date and time are required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date and time are required"],
    },
    durationCount: {
      type: Number,
      required: true,
      min: [1, "Duration must be at least 1 unit"],
    },
    durationUnit: {
      type: String,
      enum: ["hour", "day"],
      required: true,
    },
    purpose: {
      type: String,
      trim: true,
      maxlength: [500, "Purpose cannot exceed 500 characters"],
      default: "",
    },
    attendees: {
      type: Number,
      min: 1,
      default: 1,
    },
    pricingSnapshot: {
      unitRate: { type: Number, required: true, min: 0 },
      durationCount: { type: Number, required: true, min: 1 },
      subtotal: { type: Number, required: true, min: 0 },
      serviceFee: { type: Number, default: 0, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      totalAmount: { type: Number, required: true, min: 0 },
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "held",
    },
    institutionNotes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: "",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, "Cancellation reason cannot exceed 500 characters"],
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.pre("validate", function () {
  if (!this.bookingCode) {
    const num = crypto.randomInt(1000, 9999);
    const suffix = crypto.randomBytes(1).toString("hex").toUpperCase();
    this.bookingCode = `BK-${num}-${suffix}`;
  }
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate("endDate", "End date must be after start date");
  }
});

bookingSchema.index({ asset: 1, status: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
