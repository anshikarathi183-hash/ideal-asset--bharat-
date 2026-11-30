const mongoose = require("mongoose");

const INSTITUTION_TYPES = [
  "School",
  "College",
  "University",
  "Library",
  "Sports Complex",
  "Community Center",
  "Research Lab",
  "Other",
];

const institutionSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, "Institution name is required"],
      trim: true,
      minlength: [2, "Institution name must be at least 2 characters"],
      maxlength: [120, "Institution name cannot exceed 120 characters"],
    },
    type: {
      type: String,
      enum: INSTITUTION_TYPES,
      default: "Other",
    },
    email: {
      type: String,
      required: [true, "Institution email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid institution email"],
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      street: { type: String, trim: true, default: "" },
      area: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, required: [true, "City is required"] },
      state: { type: String, trim: true, default: "" },
      pincode: { type: String, trim: true, default: "" },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
      default: "",
    },
    logo: {
      type: String,
      default: "",
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    documents: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    totalRentals: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

institutionSchema.index({ "address.city": 1, type: 1 });

module.exports = mongoose.model("Institution", institutionSchema);
module.exports.INSTITUTION_TYPES = INSTITUTION_TYPES;
