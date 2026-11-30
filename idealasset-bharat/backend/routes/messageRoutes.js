const express = require("express");
const { body, param } = require("express-validator");
const messageController = require("../controllers/messageController");
const { protect } = require("../middleware/auth");
const handleValidation = require("../middleware/validate");

const router = express.Router();

router.use(protect);

router.get("/conversations", messageController.listConversations);

router.post(
  "/conversations",
  [
    body("recipientId").optional().isMongoId().withMessage("Invalid recipientId"),
    body("assetId").optional().isMongoId().withMessage("Invalid assetId"),
    body("bookingId").optional().isMongoId().withMessage("Invalid bookingId"),
  ],
  handleValidation,
  messageController.startOrGetConversation
);

router.get(
  "/conversations/:id",
  [param("id").isMongoId().withMessage("Invalid conversation identifier")],
  handleValidation,
  messageController.getConversationMessages
);

router.post(
  "/conversations/:id",
  [
    param("id").isMongoId().withMessage("Invalid conversation identifier"),
    body("text")
      .isString()
      .trim()
      .isLength({ min: 1, max: 2000 })
      .withMessage("Message text is required (max 2000 characters)"),
  ],
  handleValidation,
  messageController.sendMessage
);

router.patch(
  "/conversations/:id/read",
  [param("id").isMongoId().withMessage("Invalid conversation identifier")],
  handleValidation,
  messageController.markConversationRead
);

module.exports = router;
