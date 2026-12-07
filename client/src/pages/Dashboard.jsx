import { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Navbar from "../components/common/Navbar";
import Avatar, { AvatarStack } from "../components/ui/Avatar";
import AnimatedNumber from "../components/ui/AnimatedNumber";
import Sparkline from "../components/ui/Sparkline";
import ProgressRing from "../components/ui/ProgressRing";
import EmptyState from "../components/ui/EmptyState";
import NextSessionBar from "../components/ui/NextSessionBar";
import { SkeletonRow } from "../components/ui/Skeleton";
import {
  Coins,
  Star,
  Users,
  Calendar,
  Award,
  Target,
  Sparkles,
  MessageSquare,
  ArrowRight,
  Clock,
  Video,
  ChevronRight,
  CheckCircle2,
  TrendingUp,
  ExternalLink,
  ArrowUpRight,
} from "lucide-react";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const WEEKS_SHOWN = 8;

// Bucket timestamps into the last N weeks (oldest first)
const weeklyCounts = (dates, now) => {
  const buckets = Array(WEEKS_SHOWN).fill(0);
  dates.forEach((d) => {
    const age = Math.floor((now - d) / WEEK);
    if (age >= 0 && age < WEEKS_SHOWN) buckets[WEEKS_SHOWN - 1 - age] += 1;
  });
  return buckets;
};

// Running total, so the line climbs as sessions accumulate
const cumulative = (arr, start = 0) => {
  let total = start;
  return arr.map((v) => (total += v));
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [now] = useState(() => Date.now());

  const { data: statsData } = useQuery({
    queryKey: ["myStats"],
    queryFn: async () => {
      const response = await api.get("/users/me/stats");
      return response.data.stats;
    },
  });

  const { data: sessionsData, isLoading: loadingSessions } = useQuery({
    queryKey: ["upcomingSessions"],
    queryFn: async () => {
      try {
        const response = await api.get("/sessions/upcoming");
        return response.data.sessions || [];
      } catch {
        return [];
      }
    },
  });

  const { data: pastData } = useQuery({
    queryKey: ["pastSessionsDashboard"],
    queryFn: async () => {
      try {
        const response = await api.get("/sessions/past");
        return response.data.sessions || [];
      } catch {
        return [];
      }
    },
  });

  const { data: reviewsData } = useQuery({
    queryKey: ["myReviewsDashboard"],
    queryFn: async () => {
      try {
        const response = await api.get("/reviews/mine");
        return response.data.reviews || [];
      } catch {
        return [];
      }
    },
  });

  const { data: matchesData, isLoading: loadingMatches } = useQuery({
    queryKey: ["dashboardTopMatches"],
    queryFn: async () => {
      try {
        const response = await api.get("/matches?limit=4");
        return response.data.matches || [];
      } catch {
        return [];
      }
    },
  });

  const connectCalendar = async () => {
    try {
      const response = await api.get("/users/me/calendar/connect");
      window.location.href = response.data.authUrl;
    } catch {
      console.error("Failed to get calendar auth URL");
    }
  };

  const stats = useMemo(
    () =>
      statsData || {
        credits: user?.credits ?? 3,
        reputationScore: user?.reputationScore || 5.0,
        totalSessionsGiven: user?.totalSessionsGiven || 0,
        totalSessionsTaken: user?.totalSessionsTaken || 0,
        noShowCount: user?.noShowCount || 0,
      },
    [statsData, user]
  );

  const upcomingSessions = sessionsData || [];
  const topMatches = matchesData || [];

  // ── Trends built from real session and review history ──
  const trends = useMemo(() => {
    const completed = (pastData || []).filter((s) => s.status === "completed");
    const givenDates = completed
      .filter((s) => s.interviewer?._id === user?._id)
      .map((s) => new Date(s.scheduledAt).getTime());
    const takenDates = completed
      .filter((s) => s.interviewee?._id === user?._id)
      .map((s) => new Date(s.scheduledAt).getTime());

    const givenWeekly = weeklyCounts(givenDates, now);
    const takenWeekly = weeklyCounts(takenDates, now);
    const givenBefore = Math.max(0, (stats.totalSessionsGiven || 0) - givenWeekly.reduce((a, b) => a + b, 0));
    const takenBefore = Math.max(0, (stats.totalSessionsTaken || 0) - takenWeekly.reduce((a, b) => a + b, 0));

    // Credits: walk back from today's balance (+1 per interview given, -1 per interview taken)
    const net = givenWeekly.map((g, i) => g - takenWeekly[i]);
    const credits = Array(WEEKS_SHOWN).fill(0);
    let bal = stats.credits ?? 0;
    for (let i = WEEKS_SHOWN - 1; i >= 0; i--) {
      credits[i] = bal;
      bal -= net[i];
    }

    // Reputation: running average of review scores over time
    const reviews = [...(reviewsData || [])]
      .filter((r) => r.ratings)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const scores = reviews.map((r) => {
      const { technical = 0, communication = 0, problemSolving = 0, overall = 0 } = r.ratings;
      return (technical + communication + problemSolving + overall) / 4;
    });
    const repSeries = scores.map((_, i) => scores.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1));

    return {
      credits,
      creditsDelta: net[WEEKS_SHOWN - 1],
      given: cumulative(givenWeekly, givenBefore),
      givenDelta: givenWeekly[WEEKS_SHOWN - 1],
      taken: cumulative(takenWeekly, takenBefore),
      takenDelta: takenWeekly[WEEKS_SHOWN - 1],
      reputation: repSeries.length >= 2 ? repSeries : [stats.reputationScore || 5, stats.reputationScore || 5],
      reviewCount: reviews.length,
    };
  }, [pastData, reviewsData, stats, user?._id, now]);

  // ── Interview readiness: practice volume (60%) + peer rating (40%) ──
  const totalSessions = (stats.totalSessionsGiven || 0) + (stats.totalSessionsTaken || 0);
  const readiness =
    Math.min(totalSessions, 10) * 6 + (trends.reviewCount > 0 ? ((stats.reputationScore || 0) / 5) * 40 : 0);
  const readinessHint =
    readiness >= 80
      ? "Interview ready. Keep the streak going."
      : readiness >= 40
        ? "Good progress. A few more sessions will sharpen you."
        : "Complete a few sessions to build your readiness.";

  const statCards = [
    {
      label: "Available credits",
      value: stats.credits,
      icon: Coins,
      series: trends.credits,
      delta: trends.creditsDelta,
      deltaLabel: "this week",
      foot: "+1 for each interview you give",
      accent: true,
    },
    {
      label: "Reputation",
      value: stats.reputationScore || 0,
      decimals: 1,
      suffix: "/ 5.0",
      icon: Star,
      series: trends.reputation,
      foot: trends.reviewCount ? `From ${trends.reviewCount} peer review${trends.reviewCount > 1 ? "s" : ""}` : "No reviews yet",
    },
    {
      label: "Interviews given",
      value: stats.totalSessionsGiven,
      icon: Award,
      series: trends.given,
      delta: trends.givenDelta,
      deltaLabel: "this week",
      foot: "As interviewer",
    },
    {
      label: "Interviews taken",
      value: stats.totalSessionsTaken,
      icon: Users,
      series: trends.taken,
      delta: trends.takenDelta,
      deltaLabel: "this week",
      foot: "As candidate",
    },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  })();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-6 sm:space-y-8">
        <NextSessionBar sessions={upcomingSessions} userId={user?._id} />

        {/* ── Hero ── */}
        <section className="relative overflow-hidden rounded-xl border border-line bg-surface mt-6 sm:mt-8">
          <div className="absolute inset-0 bg-wash pointer-events-none" aria-hidden="true" />
          <div
            className="absolute inset-y-0 right-0 w-2/3 bg-dots pointer-events-none [mask-image:linear-gradient(to_left,black,transparent)]"
            aria-hidden="true"
          />

          <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center gap-8">
            <div className="flex-1 space-y-3">
              <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text">
                <Sparkles className="w-3.5 h-3.5" />
                Interview readiness
              </p>
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
                {greeting}, {user?.name?.split(" ")[0]}
              </h1>
              <p className="text-ink-muted text-sm sm:text-base max-w-xl leading-relaxed">
                Practice with peers whose skills complement yours, and turn every session into feedback you can act on.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => navigate("/matches")}
                  className="h-10 px-4 rounded-lg bg-accent hover:bg-accent-hover text-accent-fg font-medium text-sm transition-colors flex items-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  Find practice partners
                </button>
                <button
                  onClick={() => navigate("/sessions")}
                  className="h-10 px-4 rounded-lg border border-line bg-surface hover:bg-muted text-ink font-medium text-sm transition-colors flex items-center gap-2"
                >
                  <Calendar className="w-4 h-4 text-ink-subtle" />
                  My sessions
                </button>
              </div>
            </div>

            <div className="flex items-center gap-5 lg:pl-8 lg:border-l border-line">
              <ProgressRing value={readiness} label="Ready" size={120} />
              <div className="max-w-[200px] space-y-2">
                <p className="text-sm font-medium text-ink">Readiness score</p>
                <p className="text-xs text-ink-subtle leading-relaxed">{readinessHint}</p>
                <p className="text-xs text-ink-faint">
                  <span className="font-mono tabular">{totalSessions}</span> sessions
                  {trends.reviewCount > 0 && (
                    <>
                      {" "}
                      · <span className="font-mono tabular">{(stats.reputationScore || 0).toFixed(1)}</span> avg rating
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Stat cards ── */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 stagger">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="card-lift bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-ink-subtle uppercase tracking-[0.08em]">{card.label}</span>
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.accent ? "bg-accent-soft text-accent-text" : "bg-muted text-ink-muted"
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <AnimatedNumber value={card.value} decimals={card.decimals || 0} className="text-3xl font-semibold text-ink" />
                  {card.suffix && <span className="text-xs text-ink-subtle font-mono">{card.suffix}</span>}
                  {card.delta > 0 && (
                    <span className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-medium text-accent-text bg-accent-soft rounded-full px-1.5 py-0.5">
                      <ArrowUpRight className="w-3 h-3" />
                      <span className="font-mono">+{card.delta}</span>
                      <span className="hidden sm:inline">{card.deltaLabel}</span>
                    </span>
                  )}
                </div>

                <div className={`mt-3 ${card.accent ? "text-accent" : "text-ink-subtle"}`}>
                  <Sparkline data={card.series} height={34} />
                </div>

                <p className="mt-2 text-[11px] sm:text-xs text-ink-subtle">{card.foot}</p>
              </div>
            );
          })}
        </section>

        {/* ── Main grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="lg:col-span-7 space-y-6 sm:space-y-8">
            {/* Upcoming sessions */}
            <div className="bg-surface border border-line rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-accent-text" />
                  <h2 className="text-base sm:text-lg font-semibold text-ink">Upcoming sessions</h2>
                </div>
                <button
                  onClick={() => navigate("/sessions")}
                  className="text-xs font-medium text-ink-muted hover:text-ink flex items-center gap-1 group"
                >
                  View all
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>

              {loadingSessions ? (
                <div className="space-y-3">
                  <SkeletonRow />
                  <SkeletonRow />
                </div>
              ) : upcomingSessions.length === 0 ? (
                <EmptyState
                  compact
                  illustration="sessions"
                  title="No sessions scheduled yet"
                  description="Pick a matched peer and propose an interview session to start practicing."
                  action={
                    <button
                      onClick={() => navigate("/matches")}
                      className="h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg rounded-lg text-sm font-medium"
                    >
                      Find a peer
                    </button>
                  }
                />
              ) : (
                <div className="space-y-3 stagger">
                  {upcomingSessions.slice(0, 3).map((session) => {
                    const isInterviewer = session.interviewer?._id === user?._id;
                    const partner = isInterviewer ? session.interviewee : session.interviewer;
                    const dateObj = new Date(session.scheduledAt);

                    return (
                      <div
                        key={session._id}
                        className="card-lift p-4 rounded-lg border border-line bg-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={partner?.name} src={partner?.avatar} size={40} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-semibold text-ink truncate">{partner?.name}</h4>
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-accent-soft text-accent-text">
                                {isInterviewer ? "You interview" : "You are candidate"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-ink-subtle mt-0.5">
                              <Clock className="w-3.5 h-3.5" />
                              <span className="font-mono tabular">
                                {dateObj.toLocaleDateString([], { month: "short", day: "numeric" })},{" "}
                                {dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                              {session.targetRole && <span>· {session.targetRole}</span>}
                            </div>
                          </div>
                        </div>

                        {session.meetLink ? (
                          <a
                            href={session.meetLink}
                            target="_blank"
                            rel="noreferrer"
                            className="h-8 px-3 rounded-lg bg-accent hover:bg-accent-hover text-accent-fg text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Join meeting
                          </a>
                        ) : (
                          <button
                            onClick={() => navigate("/sessions")}
                            className="h-8 px-3 rounded-lg border border-line text-ink-muted hover:text-ink hover:bg-muted text-xs font-medium transition-colors shrink-0"
                          >
                            View details
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick actions */}
            <div className="bg-surface border border-line rounded-xl p-5 sm:p-6">
              <h2 className="text-base sm:text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent-text" />
                Quick actions
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
                {[
                  { title: "Find peers", desc: "Explore complementary skill matches", icon: Users, onClick: () => navigate("/matches"), accent: true },
                  { title: "Messages", desc: "Coordinate dates and interview topics", icon: MessageSquare, onClick: () => navigate("/chats") },
                  { title: "My reviews", desc: "Track technical and communication ratings", icon: Star, onClick: () => navigate("/my-feedback") },
                  {
                    title: user?.isGoogleCalendarConnected ? "Calendar connected" : "Sync calendar",
                    desc: user?.isGoogleCalendarConnected ? "Auto-synced with Google Meet" : "Connect Google Calendar",
                    icon: Calendar,
                    onClick: connectCalendar,
                    trailing: user?.isGoogleCalendarConnected ? (
                      <CheckCircle2 className="w-4 h-4 text-accent-text" />
                    ) : (
                      <ExternalLink className="w-4 h-4 text-ink-faint group-hover:text-ink transition-colors" />
                    ),
                  },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.title}
                      onClick={a.onClick}
                      className="card-lift group p-4 rounded-lg border border-line bg-subtle text-left"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center ${a.accent ? "bg-accent-soft text-accent-text" : "bg-surface border border-line text-ink-muted"
                            }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        {a.trailing || (
                          <ChevronRight className="w-4 h-4 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-ink">{a.title}</h4>
                      <p className="text-xs text-ink-subtle mt-0.5">{a.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6 sm:space-y-8">
            {/* Recommended peers */}
            <div className="bg-surface border border-line rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-accent-text" />
                  <h2 className="text-base sm:text-lg font-semibold text-ink">Recommended peers</h2>
                </div>
                <button onClick={() => navigate("/matches")} className="text-xs font-medium text-ink-muted hover:text-ink">
                  View all
                </button>
              </div>

              {topMatches.length > 0 && (
                <div className="flex items-center gap-3 mb-4 mt-2">
                  <AvatarStack people={topMatches.map((m) => m.user)} size={26} />
                  <p className="text-xs text-ink-subtle">
                    <span className="font-mono tabular text-ink">{topMatches.length}</span>{" "}
                    {topMatches.length === 1 ? "peer matches" : "peers match"} your skills
                  </p>
                </div>
              )}

              {loadingMatches ? (
                <div className="space-y-3 mt-4">
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                </div>
              ) : topMatches.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    compact
                    illustration="peers"
                    title="No peers found yet"
                    description="Add the skills you teach and want to learn in your profile to get matched."
                  />
                </div>
              ) : (
                <div className="space-y-2.5 stagger">
                  {topMatches.slice(0, 3).map((item) => {
                    const peer = item.user;
                    const score = Math.round(item.score ?? item.matchScore ?? 0);
                    return (
                      <div
                        key={peer._id}
                        className="card-lift p-3 rounded-lg border border-line bg-subtle flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={peer.name} src={peer.avatar} size={38} />
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-ink truncate">{peer.name}</h4>
                            <p className="text-[11px] text-ink-subtle truncate">
                              Teaches {peer.skillsOffered?.slice(0, 2).join(", ") || "general tech"}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1 w-20 rounded-full bg-muted overflow-hidden">
                                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, score)}%` }} />
                              </div>
                              <span className="text-[10px] font-mono tabular text-ink-subtle">{score}% match</span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => navigate("/matches")}
                          className="h-8 px-3 rounded-lg border border-line bg-surface hover:bg-muted text-ink text-xs font-medium shrink-0 transition-colors"
                        >
                          Connect
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Skills */}
            <div className="bg-surface border border-line rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
                  <Award className="w-5 h-5 text-accent-text" />
                  Your skill exchange
                </h2>
                <button onClick={() => navigate("/profile")} className="text-xs font-medium text-ink-muted hover:text-ink">
                  Edit skills
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-[11px] font-medium text-ink-subtle uppercase tracking-[0.08em] mb-2">You teach</h3>
                  {user?.skillsOffered?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {user.skillsOffered.map((skill) => (
                        <span key={skill} className="text-xs font-medium px-2.5 py-1 rounded-md bg-accent-soft text-accent-text">
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-subtle">No teaching skills added yet</p>
                  )}
                </div>

                <div className="pt-4 border-t border-line">
                  <h3 className="text-[11px] font-medium text-ink-subtle uppercase tracking-[0.08em] mb-2">You want to practice</h3>
                  {user?.skillsWanted?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {user.skillsWanted.map((skill) => (
                        <span key={skill} className="text-xs font-medium px-2.5 py-1 rounded-md bg-muted text-ink-muted border border-line">
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-subtle">No learning skills added yet</p>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
