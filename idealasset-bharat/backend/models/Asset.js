const mongoose = require("mongoose");

const ASSET_CATEGORIES = [
  "Classroom",
  "Library",
  "Science Lab",
  "Auditorium",
  "Sports Ground",
  "Community Hall",
  "Conference Hall",
  "Workspace",
  "Generators",
  "Printers",
  "Tools",
  "Cameras",
  "Vehicles",
  "Other",
];

const AVAILABILITY_STATUSES = [
  "Available Now",
  "Available Tomorrow",
  "In Use",
  "Maintenance",
  "Unavailable",
];

const unavailableWindowSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reason: { type: String, trim: true, default: "Blocked by institution" },
  },
  { _id: true }
);

const assetSchema = new mongoose.Schema(
  {
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Asset title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [140, "Title cannot exceed 140 characters"],
    },
    category: {
      type: String,
      enum: ASSET_CATEGORIES,
      required: [true, "Asset category is required"],
      index: true,
    },
    description: {
      type: String,
      required: [true, "Asset description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    facilities: {
      type: [String],
      default: [],
    },
    capacity: {
      type: Number,
      min: [1, "Capacity must be at least 1"],
      default: 1,
    },
    location: {
      address: { type: String, trim: true, default: "" },
      area: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, required: [true, "City is required"], index: true },
      state: { type: String, trim: true, default: "" },
      pincode: { type: String, trim: true, default: "" },
      displayLocation: { type: String, trim: true, default: "" },
    },
    pricing: {
      amount: {
        type: Number,
        required: [true, "Pricing amount is required"],
        min: [0, "Price cannot be negative"],
      },
      unit: {
        type: String,
        enum: ["hour", "day"],
        default: "hour",
      },
      serviceFee: {
        type: Number,
        default: 0,
        min: 0,
      },
      discount: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
    bookingConditions: {
      minDuration: { type: Number, default: 1, min: 1 },
      maxDuration: { type: Number, default: 30, min: 1 },
      operatingHours: { type: String, trim: true, default: "8:00 AM - 8:00 PM" },
      rules: { type: [String], default: [] },
      instantBook: { type: Boolean, default: false },
    },
    images: {
      type: [String],
      default: [],
    },
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: "Available Now",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    unavailableDates: {
      type: [unavailableWindowSchema],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

assetSchema.pre("save", function () {
  if (!this.location.displayLocation) {
    const parts = [this.location.area, this.location.city].filter(Boolean);
    this.location.displayLocation = parts.join(", ");
  }
});

assetSchema.index({ title: "text", description: "text", "location.displayLocation": "text" });

module.exports = mongoose.model("Asset", assetSchema);
module.exports.ASSET_CATEGORIES = ASSET_CATEGORIES;
module.exports.AVAILABILITY_STATUSES = AVAILABILITY_STATUSES;
