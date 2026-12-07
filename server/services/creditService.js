const User = require("../models/User");
const Session = require("../models/Session");

async function transferCredits(sessionId) {
  // 1. Atomically claim the session for credit transfer.
  // This ensures idempotency: only one concurrent process can succeed.
  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      interviewerConfirmed: true,
      intervieweeConfirmed: true,
      creditsTransferred: false,
    },
    {
      $set: {
        creditsTransferred: true,
        status: "completed",
      },
    },
    { new: true }
  ).populate("interviewer interviewee");

  if (!session) {
    const existing = await Session.findById(sessionId);
    if (!existing) throw new Error("Session not found");
    if (existing.creditsTransferred) throw new Error("Credits already transferred");
    if (!existing.interviewerConfirmed || !existing.intervieweeConfirmed) {
      throw new Error("Both parties must confirm before credits transfer");
    }
    throw new Error("Unable to claim session for credit transfer");
  }

  // 2. Atomically deduct credit from interviewee ONLY if credits >= 1
  const intervieweeUpdate = await User.findOneAndUpdate(
    {
      _id: session.interviewee._id,
      credits: { $gte: 1 },
    },
    {
      $inc: { credits: -1, totalSessionsTaken: 1 },
    },
    { new: true }
  );

  if (!intervieweeUpdate) {
    // Rollback session state if interviewee does not have enough credits
    await Session.findByIdAndUpdate(sessionId, {
      $set: {
        creditsTransferred: false,
        status: "scheduled",
      },
    });
    throw new Error("Insufficient credits");
  }

  // 3. Atomically credit the interviewer
  try {
    await User.findByIdAndUpdate(session.interviewer._id, {
      $inc: { credits: +1, totalSessionsGiven: 1 },
    });
  } catch (err) {
    console.error("Error crediting interviewer in session transfer:", err);
    // Compensating transaction: refund interviewee and reset session
    await User.findByIdAndUpdate(session.interviewee._id, {
      $inc: { credits: +1, totalSessionsTaken: -1 },
    });
    await Session.findByIdAndUpdate(sessionId, {
      $set: {
        creditsTransferred: false,
        status: "scheduled",
      },
    });
    throw new Error("Failed to credit interviewer, transaction rolled back");
  }

  return session;
}

module.exports = { transferCredits };
