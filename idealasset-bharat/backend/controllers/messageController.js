const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Asset = require("../models/Asset");
const Booking = require("../models/Booking");
const AppError = require("../utils/AppError");

function isParticipant(conversation, userId) {
  return (conversation.participants || []).some((p) => {
    const id = p._id ? p._id : p;
    return id.equals(userId);
  });
}

function formatConversation(conversation, currentUserId) {
  const otherParticipant = (conversation.participants || []).find((p) => {
    const id = p._id ? p._id : p;
    return !id.equals(currentUserId);
  });

  const unreadEntry = (conversation.unreadCounts || []).find((entry) =>
    entry.user.equals(currentUserId)
  );

  return {
    id: conversation._id,
    _id: conversation._id,
    participant: otherParticipant || null,
    asset: conversation.asset || null,
    booking: conversation.booking || null,
    lastMessageText: conversation.lastMessageText || "",
    lastMessageAt: conversation.lastMessageAt,
    unreadCount: unreadEntry ? unreadEntry.count : 0,
  };
}

async function listConversations(req, res, next) {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate("participants", "name avatar role verified")
      .populate("asset", "title images location pricing")
      .populate("booking", "bookingCode status startDate endDate")
      .sort({ lastMessageAt: -1 });

    return res.json({
      success: true,
      conversations: conversations.map((c) => formatConversation(c, req.user._id)),
    });
  } catch (error) {
    return next(error);
  }
}

async function startOrGetConversation(req, res, next) {
  try {
    const { recipientId, assetId, bookingId, initialMessage } = req.body;

    let resolvedRecipientId = recipientId;
    let resolvedAssetId = assetId || null;
    let resolvedBookingId = bookingId || null;

    if (!resolvedRecipientId && resolvedBookingId) {
      const booking = await Booking.findById(resolvedBookingId).populate("institution", "owner");
      if (!booking) {
        return next(new AppError("Booking not found", 404));
      }
      resolvedAssetId = resolvedAssetId || booking.asset;
      resolvedRecipientId = booking.user.equals(req.user._id)
        ? booking.institution?.owner
        : booking.user;
    }

    if (!resolvedRecipientId && resolvedAssetId) {
      const asset = await Asset.findById(resolvedAssetId);
      if (!asset) {
        return next(new AppError("Asset not found", 404));
      }
      resolvedRecipientId = asset.owner;
    }

    if (!resolvedRecipientId) {
      return next(new AppError("Recipient, assetId, or bookingId is required", 400));
    }

    if (String(resolvedRecipientId) === req.user._id.toString()) {
      return next(new AppError("Cannot start a conversation with yourself", 400));
    }

    const query = {
      participants: { $all: [req.user._id, resolvedRecipientId] },
    };
    if (resolvedAssetId) {
      query.asset = resolvedAssetId;
    }

    let conversation = await Conversation.findOne(query);
    let created = false;

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, resolvedRecipientId],
        asset: resolvedAssetId,
        booking: resolvedBookingId,
        unreadCounts: [
          { user: req.user._id, count: 0 },
          { user: resolvedRecipientId, count: 0 },
        ],
      });
      created = true;
    }

    if (initialMessage && initialMessage.trim()) {
      const msg = await Message.create({
        conversation: conversation._id,
        sender: req.user._id,
        text: initialMessage.trim(),
        readBy: [req.user._id],
      });

      conversation.lastMessageText = msg.text;
      conversation.lastMessageAt = msg.createdAt;
      conversation.unreadCounts = (conversation.unreadCounts || []).map((entry) =>
        entry.user.equals(resolvedRecipientId)
          ? { user: entry.user, count: (entry.count || 0) + 1 }
          : entry
      );
      await conversation.save();
    }

    const populated = await Conversation.findById(conversation._id)
      .populate("participants", "name avatar role verified")
      .populate("asset", "title images location pricing")
      .populate("booking", "bookingCode status startDate endDate");

    return res.status(created ? 201 : 200).json({
      success: true,
      conversation: formatConversation(populated, req.user._id),
    });
  } catch (error) {
    return next(error);
  }
}

async function getConversationMessages(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate("participants", "name avatar role verified")
      .populate("asset", "title images location pricing")
      .populate("booking", "bookingCode status startDate endDate");

    if (!conversation) {
      return next(new AppError("Conversation not found", 404));
    }
    if (!isParticipant(conversation, req.user._id)) {
      return next(new AppError("You do not have access to this conversation", 403));
    }

    const messages = await Message.find({ conversation: conversation._id })
      .populate("sender", "name avatar role")
      .sort({ createdAt: 1 });

    // Mark conversation read for current user
    const hasUnread = (conversation.unreadCounts || []).some(
      (entry) => entry.user.equals(req.user._id) && entry.count > 0
    );
    if (hasUnread) {
      conversation.unreadCounts = conversation.unreadCounts.map((entry) =>
        entry.user.equals(req.user._id) ? { user: entry.user, count: 0 } : entry
      );
      await conversation.save();
    }

    return res.json({
      success: true,
      conversation: formatConversation(conversation, req.user._id),
      messages,
    });
  } catch (error) {
    return next(error);
  }
}

async function sendMessage(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return next(new AppError("Conversation not found", 404));
    }
    if (!isParticipant(conversation, req.user._id)) {
      return next(new AppError("You do not have access to this conversation", 403));
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text: req.body.text.trim(),
      readBy: [req.user._id],
    });

    conversation.lastMessageText = message.text;
    conversation.lastMessageAt = message.createdAt;
    conversation.unreadCounts = conversation.participants.map((participantId) => {
      const existing = (conversation.unreadCounts || []).find((entry) =>
        entry.user.equals(participantId)
      );
      if (participantId.equals(req.user._id)) {
        return { user: participantId, count: 0 };
      }
      return { user: participantId, count: (existing?.count || 0) + 1 };
    });
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      "sender",
      "name avatar role"
    );

    return res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    return next(error);
  }
}

async function markConversationRead(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return next(new AppError("Conversation not found", 404));
    }
    if (!isParticipant(conversation, req.user._id)) {
      return next(new AppError("You do not have access to this conversation", 403));
    }

    conversation.unreadCounts = (conversation.unreadCounts || []).map((entry) =>
      entry.user.equals(req.user._id) ? { user: entry.user, count: 0 } : entry
    );
    await conversation.save();

    return res.json({
      success: true,
      message: "Conversation marked as read",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listConversations,
  startOrGetConversation,
  getConversationMessages,
  sendMessage,
  markConversationRead,
};
