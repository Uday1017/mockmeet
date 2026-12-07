import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Video, CalendarClock, ArrowRight } from "lucide-react";
import Avatar from "./Avatar";

const DAY = 24 * 60 * 60 * 1000;

const formatCountdown = (ms) => {
  if (ms <= 0) return "Starting now";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}h ${pad(m)}m ${pad(s)}s` : `${pad(m)}m ${pad(s)}s`;
};

// Sticky reminder shown when a session starts within the next 24 hours.
const NextSessionBar = ({ sessions = [], userId }) => {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const next = sessions
    .filter((s) => s.status === "scheduled" || !s.status)
    .map((s) => ({ s, at: new Date(s.scheduledAt).getTime() }))
    .filter(({ at }) => at - now < DAY && now - at < 60 * 60 * 1000)
    .sort((a, b) => a.at - b.at)[0];

  if (!next) return null;

  const { s, at } = next;
  const isInterviewer = s.interviewer?._id === userId;
  const partner = isInterviewer ? s.interviewee : s.interviewer;
  const startingSoon = at - now < 15 * 60 * 1000;

  return (
    <div className="sticky top-14 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-2.5 bg-canvas/85 backdrop-blur border-b border-line">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className={`w-2 h-2 rounded-full bg-accent shrink-0 ${startingSoon ? "badge-pulse" : ""}`} />
          <Avatar name={partner?.name} src={partner?.avatar} size={28} />
          <p className="text-sm text-ink-muted truncate">
            <span className="font-medium text-ink">Next session</span> with {partner?.name || "your peer"}
            {s.targetRole ? ` · ${s.targetRole}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-muted text-sm font-mono tabular text-ink">
            <CalendarClock className="w-3.5 h-3.5 text-ink-subtle" />
            {formatCountdown(at - now)}
          </span>
          {s.meetLink ? (
            <a
              href={s.meetLink}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium inline-flex items-center gap-1.5"
            >
              <Video className="w-4 h-4" />
              Join
            </a>
          ) : (
            <button
              onClick={() => navigate("/sessions")}
              className="h-8 px-3 rounded-md border border-line text-sm font-medium text-ink hover:bg-muted inline-flex items-center gap-1.5"
            >
              Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default NextSessionBar;
