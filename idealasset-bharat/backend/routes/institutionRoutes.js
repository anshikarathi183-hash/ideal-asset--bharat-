const express = require("express");
const { body, param } = require("express-validator");
const institutionController = require("../controllers/institutionController");
const { protect, optionalProtect, authorize } = require("../middleware/auth");
const handleValidation = require("../middleware/validate");

const router = express.Router();

router.post(
  "/register",
  optionalProtect,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage("Institution name must be between 2 and 120 characters"),
    body("email").isEmail().withMessage("Valid institution email is required"),
  ],
  handleValidation,
  institutionController.registerInstitution
);

router.post(
  "/login",
  [body("password").notEmpty().withMessage("Password is required")],
  handleValidation,
  institutionController.loginInstitution
);

router.get("/", institutionController.listInstitutions);
router.get("/me", protect, authorize("institution", "admin"), institutionController.getMyInstitution);
router.put("/me", protect, authorize("institution", "admin"), institutionController.updateMyInstitution);

router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid institution identifier")],
  handleValidation,
  institutionController.getInstitutionById
);

router.patch(
  "/:id/verify",
  protect,
  authorize("admin"),
  [
    param("id").isMongoId().withMessage("Invalid institution identifier"),
    body("verificationStatus")
      .isIn(["pending", "verified", "rejected"])
      .withMessage("Status must be pending, verified, or rejected"),
  ],
  handleValidation,
  institutionController.verifyInstitution
);

module.exports = router;
