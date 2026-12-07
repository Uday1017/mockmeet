const Message = require("../models/Message");
const Match = require("../models/Match");

// ────────────────────────────────────────────────
// @route   GET /api/messages/:matchId
// @access  Private
// ────────────────────────────────────────────────
const getMessages = async (req, res) => {
  try {
    const { matchId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;

    // Make sure the user is part of this match
    const match = await Match.findById(matchId);
    if (!match) {
      return res.status(404).json({ message: "Match not found" });
    }

    const isPartOfMatch =
      match.userA.toString() === req.user._id.toString() ||
      match.userB.toString() === req.user._id.toString();

    if (!isPartOfMatch) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Fetch messages — newest first, then reverse for display
    const messages = await Message.find({ matchId })
      .populate("sender", "name avatar")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      messages: messages.reverse(),
      page,
    });
  } catch (error) {
    console.error("getMessages error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ────────────────────────────────────────────────
// @route   PATCH /api/messages/:matchId/read
// @access  Private
// ────────────────────────────────────────────────
const markAsRead = async (req, res) => {
  try {
    const { matchId } = req.params;

    // Mark all unread messages in this match as read
    // Only mark messages sent by the OTHER user
    await Message.updateMany(
      {
        matchId,
        sender: { $ne: req.user._id },
        isRead: false,
      },
      { $set: { isRead: true } },
    );

    res.status(200).json({ message: "Messages marked as read" });
  } catch (error) {
    console.error("markAsRead error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ────────────────────────────────────────────────
// @route   GET /api/messages/conversations
// @access  Private
// ────────────────────────────────────────────────
const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    // Find all matches for this user that are accepted or have existing messages
    const matches = await Match.find({
      $or: [{ userA: currentUserId }, { userB: currentUserId }],
      status: { $nin: ["rejected", "blocked"] },
    })
      .populate("userA", "name avatar bio skillsOffered skillsWanted reputationScore city email")
      .populate("userB", "name avatar bio skillsOffered skillsWanted reputationScore city email")
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    const conversations = await Promise.all(
      matches.map(async (match) => {
        const otherUser =
          match.userA && match.userA._id.toString() === currentUserId.toString()
            ? match.userB
            : match.userA;

        if (!otherUser) return null;

        const lastMessage = await Message.findOne({ matchId: match._id })
          .sort({ createdAt: -1 })
          .populate("sender", "name avatar");

        const unreadCount = await Message.countDocuments({
          matchId: match._id,
          sender: { $ne: currentUserId },
          isRead: false,
        });

        const lastActivity = lastMessage
          ? lastMessage.createdAt
          : match.lastMessageAt || match.updatedAt || match.createdAt;

        return {
          matchId: match._id,
          otherUser,
          matchScore: match.matchScore,
          status: match.status,
          lastMessage: lastMessage
            ? {
                _id: lastMessage._id,
                content: lastMessage.content,
                sender: lastMessage.sender,
                type: lastMessage.type,
                createdAt: lastMessage.createdAt,
                isRead: lastMessage.isRead,
              }
            : null,
          unreadCount,
          lastActivity,
        };
      })
    );

    const validConversations = conversations
      .filter(Boolean)
      .sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity));

    res.status(200).json({ conversations: validConversations });
  } catch (error) {
    console.error("getConversations error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { getMessages, markAsRead, getConversations };
