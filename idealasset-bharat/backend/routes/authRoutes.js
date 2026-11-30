const express = require("express");
const { body, param } = require("express-validator");
const rateLimit = require("express-rate-limit");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const handleValidation = require("../middleware/validate");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

router.post(
  "/register",
  authLimiter,
  [
    body("password")
      .isString()
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
    body("name")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage("Name must be between 2 and 80 characters"),
    body("email")
      .optional({ values: "falsy" })
      .isEmail()
      .withMessage("Please provide a valid email address"),
  ],
  handleValidation,
  authController.register
);

router.post(
  "/login",
  authLimiter,
  [
    body("password").notEmpty().withMessage("Password is required"),
  ],
  handleValidation,
  authController.login
);

router.post("/logout", protect, authController.logout);
router.get("/me", protect, authController.getMe);

router.put(
  "/profile",
  protect,
  [
    body("name")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage("Name must be between 2 and 80 characters"),
    body("email")
      .optional({ values: "falsy" })
      .isEmail()
      .withMessage("Please provide a valid email address"),
  ],
  handleValidation,
  authController.updateProfile
);

router.put(
  "/saved-assets/:assetId",
  protect,
  [param("assetId").isMongoId().withMessage("Invalid asset identifier")],
  handleValidation,
  authController.toggleSavedAsset
);

router.put(
  "/password",
  protect,
  [
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword")
      .isString()
      .isLength({ min: 6 })
      .withMessage("New password must be at least 6 characters"),
  ],
  handleValidation,
  authController.changePassword
);

module.exports = router;
