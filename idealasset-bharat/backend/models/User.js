const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const savedLocationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      match: [/^[+\d\s()-]{7,20}$/, "Please provide a valid phone number"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "institution", "admin"],
      default: "user",
    },
    avatar: {
      type: String,
      default: "/profile.jpg",
    },
    verified: {
      type: Boolean,
      default: false,
    },
    savedLocations: {
      type: [savedLocationSchema],
      default: [],
    },
    savedAssets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Asset",
      },
    ],
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure empty strings do not collide on sparse unique indexes and require email or phone.
userSchema.pre("validate", function () {
  if (typeof this.email === "string" && !this.email.trim()) {
    this.email = undefined;
  }
  if (typeof this.phone === "string" && !this.phone.trim()) {
    this.phone = undefined;
  }
  if (!this.email && !this.phone) {
    this.invalidate("email", "Either email or phone number is required");
  }
});

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
