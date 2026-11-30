const express = require("express");
const { body, param } = require("express-validator");
const assetController = require("../controllers/assetController");
const { protect, authorize } = require("../middleware/auth");
const { uploadAssetImages } = require("../middleware/upload");
const handleValidation = require("../middleware/validate");

const router = express.Router();

router.get("/", assetController.listAssets);
router.get("/categories", assetController.getCategorySummary);

router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid asset identifier")],
  handleValidation,
  assetController.getAssetById
);

router.post(
  "/",
  protect,
  authorize("institution", "admin"),
  uploadAssetImages.array("images", 6),
  [
    body("title")
      .trim()
      .isLength({ min: 3, max: 140 })
      .withMessage("Asset title must be between 3 and 140 characters"),
    body("category").notEmpty().withMessage("Asset category is required"),
    body("description")
      .trim()
      .notEmpty()
      .withMessage("Asset description is required"),
  ],
  handleValidation,
  assetController.createAsset
);

router.put(
  "/:id",
  protect,
  authorize("institution", "admin"),
  uploadAssetImages.array("images", 6),
  [param("id").isMongoId().withMessage("Invalid asset identifier")],
  handleValidation,
  assetController.updateAsset
);

router.patch(
  "/:id/availability",
  protect,
  authorize("institution", "admin"),
  [param("id").isMongoId().withMessage("Invalid asset identifier")],
  handleValidation,
  assetController.updateAssetAvailability
);

router.post(
  "/:id/images",
  protect,
  authorize("institution", "admin"),
  [param("id").isMongoId().withMessage("Invalid asset identifier")],
  handleValidation,
  uploadAssetImages.array("images", 6),
  assetController.uploadImages
);

router.delete(
  "/:id",
  protect,
  authorize("institution", "admin"),
  [param("id").isMongoId().withMessage("Invalid asset identifier")],
  handleValidation,
  assetController.deleteAsset
);

module.exports = router;
