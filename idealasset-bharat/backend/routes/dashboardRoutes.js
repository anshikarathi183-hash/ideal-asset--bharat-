const express = require("express");
const dashboardController = require("../controllers/dashboardController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/user", protect, dashboardController.getUserDashboard);
router.get(
  "/institution",
  protect,
  authorize("institution", "admin"),
  dashboardController.getInstitutionDashboard
);

module.exports = router;
