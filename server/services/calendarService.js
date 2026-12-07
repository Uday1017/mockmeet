const { google } = require("googleapis");

const getOAuthClient = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );
};

// ── Generate auth URL for user to connect their calendar ──
const getAuthUrl = () => {
  const oauth2Client = getOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/calendar.events"],
  });
};

// ── Exchange code for tokens ──
const getTokensFromCode = async (code) => {
  const oauth2Client = getOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
};

// ── Create calendar event for a session ──
const createCalendarEvent = async (
  userTokens,
  session,
  interviewerName,
  intervieweeName,
) => {
  try {
    const oauth2Client = getOAuthClient();
    oauth2Client.setCredentials(userTokens);

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    const startTime = new Date(session.scheduledAt);
    const endTime = new Date(
      startTime.getTime() + session.duration * 60 * 1000,
    );

    const event = {
      summary: `MockMeet — ${session.targetRole || "Mock Interview"}`,
      description: `Mock interview session on MockMeet.\nInterviewer: ${interviewerName}\nInterviewee: ${intervieweeName}\nDifficulty: ${session.difficulty}`,
      start: {
        dateTime: startTime.toISOString(),
        timeZone: "Asia/Kolkata",
      },
      end: {
        dateTime: endTime.toISOString(),
        timeZone: "Asia/Kolkata",
      },
      conferenceData: {
        createRequest: {
          requestId: session._id.toString(),
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: "email", minutes: 60 },
          { method: "popup", minutes: 15 },
        ],
      },
    };

    const response = await calendar.events.insert({
      calendarId: "primary",
      resource: event,
      conferenceDataVersion: 1,
    });

    return {
      calendarEventId: response.data.id,
      meetLink: response.data.hangoutLink || session.meetLink || "",
    };
  } catch (error) {
    console.error("Calendar event creation error:", error.message);
    return null;
  }
};

module.exports = { getAuthUrl, getTokensFromCode, createCalendarEvent };
