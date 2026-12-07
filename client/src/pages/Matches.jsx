import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Navbar from "../components/common/Navbar";
import { Users, Sparkles, MessageSquare, Check, ArrowRight, GraduationCap, MapPin, Star, Info, Inbox, Link2 } from "lucide-react";
import Avatar from "../components/ui/Avatar";
import SegmentedTabs from "../components/ui/SegmentedTabs";
import UIEmptyState from "../components/ui/EmptyState";
import { SkeletonList } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/toastContext";

const Matches = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState("discover");
  const [sentIds, setSentIds] = useState([]);
  const toast = useToast();

  // Fetch potential matches
  const { data: potentialData, isLoading: loadingPotential } = useQuery({
    queryKey: ["potentialMatches"],
    queryFn: async () => {
      const response = await api.get("/matches");
      return response.data;
    },
  });

  // Fetch accepted matches
  const { data: acceptedData, isLoading: loadingAccepted } = useQuery({
    queryKey: ["acceptedMatches"],
    queryFn: async () => {
      const response = await api.get("/matches/accepted");
      return response.data;
    },
  });

  // Fetch ALL matches (pending + accepted + rejected)
  const { data: allMatchesData } = useQuery({
    queryKey: ["allMatches"],
    queryFn: async () => {
      const response = await api.get("/matches/all");
      return response.data;
    },
  });

  // Send match request mutation
  const sendRequest = useMutation({
    mutationFn: async (targetUserId) => {
      const response = await api.post("/matches", { targetUserId });
      return response.data;
    },
    onSuccess: (_, targetUserId) => {
      setSentIds((prev) => [...prev, targetUserId]);
      const peer = (potentialData?.matches || []).find((m) => m.user._id === targetUserId)?.user;
      toast.success(peer ? `Request sent to ${peer.name}` : "Match request sent");
      queryClient.invalidateQueries(["potentialMatches"]);
      queryClient.invalidateQueries(["acceptedMatches"]);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to send match request");
    },
  });

  const potential = potentialData?.matches || [];
  const accepted = acceptedData?.matches || [];
  const allMatches = allMatchesData?.matches || [];

  const pendingIncomingCount = allMatches.filter(
    (m) => m.status === "pending" && m.initiatedBy !== currentUser?._id
  ).length;

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Navbar */}
      <Navbar customTitle="Matches" />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Complementary skill matching
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Discover interview peers
            </h1>
            <p className="text-sm text-ink-muted mt-1 max-w-2xl">
              Candidates sorted by skill complementarity score. Connect with peers who know what you want to learn, and want to learn what you teach.
            </p>
          </div>

          {/* Quick tip banner */}
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-subtle border border-line text-xs text-ink-muted max-w-xs">
            <Info className="w-4 h-4 shrink-0 text-accent-text" />
            <span>You can practice with any candidate, regardless of match score.</span>
          </div>
        </div>

        <SegmentedTabs
          className="mb-8"
          value={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "discover", label: "Discover", icon: Users, count: potential.length },
            { id: "requests", label: "Requests", icon: Inbox, count: pendingIncomingCount },
            { id: "connected", label: "Connected", icon: Link2, count: accepted.length },
          ]}
        />

        {/* Tab Content */}
        {activeTab === "discover" && (
          <>
            {loadingPotential ? (
              <LoadingGrid />
            ) : potential.length === 0 ? (
              <EmptyState
                illustration="peers"
                message="No other candidates found"
                description="You're early to MockMeet! Update your profile or invite colleagues to practice."
                buttonText="Update My Profile"
                onClick={() => navigate("/profile")}
              />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
                {potential.map((match) => {
                  const existingMatch = allMatches.find(
                    (m) => m.userA._id === match.user._id || m.userB._id === match.user._id
                  );
                  const isAccepted = existingMatch?.status === "accepted";
                  const isPending = existingMatch?.status === "pending";

                  return (
                    <MatchCard
                      key={match.user._id}
                      match={match}
                      isSent={sentIds.includes(match.user._id)}
                      isAccepted={isAccepted}
                      isPending={isPending}
                      me={currentUser}
                      onSendRequest={() => sendRequest.mutate(match.user._id)}
                      onOpenChat={() => {
                        if (existingMatch && isAccepted) {
                          navigate(`/chats/${existingMatch._id}`);
                        }
                      }}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "requests" && (
          <>
            {allMatches.filter((m) => m.status === "pending" && m.initiatedBy !== currentUser?._id).length === 0 ? (
              <EmptyState
                illustration="messages"
                message="No pending requests"
                description="When someone sends you a match request, you will see their details here to accept or decline."
                buttonText="Discover Candidates"
                onClick={() => setActiveTab("discover")}
              />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
                {allMatches
                  .filter((m) => m.status === "pending" && m.initiatedBy !== currentUser?._id)
                  .map((matchRequest) => (
                    <RequestCard key={matchRequest._id} matchRequest={matchRequest} />
                  ))}
              </div>
            )}
          </>
        )}

        {activeTab === "connected" && (
          <>
            {loadingAccepted ? (
              <LoadingGrid />
            ) : accepted.length === 0 ? (
              <EmptyState
                illustration="peers"
                message="No active connections yet"
                description="Send match requests in the Discover tab to connect with peers and unlock chat and scheduling."
                buttonText="Discover Candidates"
                onClick={() => setActiveTab("discover")}
              />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
                {accepted.map((match) => (
                  <ConnectedCard key={match._id} match={match} currentUserId={currentUser?._id} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

// ── Match Card for Discover Tab ──
const overlapPct = (offered = [], wanted = []) => {
  if (!wanted.length) return 0;
  const set = new Set(offered.map((s) => s.toLowerCase()));
  return Math.round((wanted.filter((w) => set.has(w.toLowerCase())).length / wanted.length) * 100);
};

const MatchCard = ({ match, isSent, isAccepted, isPending, onSendRequest, onOpenChat, me }) => {
  const { user } = match;
  const score = Math.round(match.score ?? match.matchScore ?? 0);
  const bTeachesA = Math.round(match.bTeachesA ?? overlapPct(user.skillsOffered, me?.skillsWanted));
  const aTeachesB = Math.round(match.aTeachesB ?? overlapPct(me?.skillsOffered, user.skillsWanted));

  const getScoreBadge = (sc) => {
    if (sc >= 80) return "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60";
    if (sc >= 50) return "bg-muted text-ink-muted border-line";
    return "bg-muted text-ink-muted border-line";
  };

  return (
    <div className="card-lift bg-surface rounded-xl border border-line p-5 flex flex-col justify-between group">
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} src={user.avatar} size={44} />
            <div>
              <h3 className="text-sm font-semibold text-ink">
                {user.name}
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-ink-subtle mt-0.5">
                {user.college ? (
                  <span className="flex items-center gap-1 truncate max-w-[140px]">
                    <GraduationCap className="w-3 h-3 text-ink-subtle" />
                    {user.college}
                  </span>
                ) : (
                  <span>General Candidate</span>
                )}
              </div>
            </div>
          </div>

          {/* Match score badge */}
          <div className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getScoreBadge(score)} shrink-0`}>
            <span className="font-mono tabular">{score}%</span> match
          </div>
        </div>

        {/* Bio */}
        {user.bio && (
          <p className="text-xs text-ink-muted line-clamp-2 mb-3 bg-subtle p-2.5 rounded-lg border border-line">
            {user.bio}
          </p>
        )}

        {/* Skill Exchange Matrix */}
        <div className="space-y-3 my-3">
          <SkillPillsRow
            label="They teach you"
            skills={user.skillsOffered}
            highlight={me?.skillsWanted}
            coverage={bTeachesA}
          />
          <SkillPillsRow
            label="You teach them"
            skills={user.skillsWanted}
            highlight={me?.skillsOffered}
            coverage={aTeachesB}
          />
          <ExchangeBar learn={bTeachesA} teach={aTeachesB} />
        </div>
      </div>

      {/* Footer Info & Action */}
      <div className="pt-3 border-t border-line mt-2">
        <div className="flex items-center justify-between text-xs text-ink-subtle mb-3">
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span className="font-semibold text-ink">
              {user.reputationScore?.toFixed(1) || "5.0"}
            </span>
            <span>Reputation</span>
          </div>
          {user.city && (
            <div className="flex items-center gap-1 text-[11px]">
              <MapPin className="w-3 h-3 text-ink-subtle" />
              <span>{user.city}</span>
            </div>
          )}
        </div>

        {/* Buttons */}
        {isAccepted ? (
          <button
            onClick={onOpenChat}
            className="w-full h-10 rounded-lg text-sm font-medium transition-colors bg-ink text-canvas hover:opacity-90 flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Open chat</span>
          </button>
        ) : isPending ? (
          <button
            disabled
            className="w-full h-10 rounded-lg text-sm font-medium bg-muted text-ink-muted border border-line cursor-not-allowed text-center"
          >
            Request pending
          </button>
        ) : (
          <button
            onClick={onSendRequest}
            disabled={isSent}
            className={`w-full h-10 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${isSent
              ? "bg-muted text-ink-subtle cursor-not-allowed"
              : "bg-accent hover:bg-accent-hover text-accent-fg"
              }`}
          >
            {isSent ? (
              <>
                <Check className="w-4 h-4 text-accent-text animate-check" />
                <span>Request sent</span>
              </>
            ) : (
              <>
                <span>Connect and practice</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

// ── Request Card for Incoming Requests ──
const RequestCard = ({ matchRequest }) => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const otherUser = matchRequest.userA._id === currentUser?._id
    ? matchRequest.userB
    : matchRequest.userA;

  const acceptMutation = useMutation({
    mutationFn: async () => {
      const response = await api.patch(`/matches/${matchRequest._id}/accept`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["allMatches"]);
      queryClient.invalidateQueries(["acceptedMatches"]);
      toast.success(`You are now connected with ${otherUser?.name || "your peer"}`);
    },
    onError: () => toast.error("Could not accept the request. Please try again."),
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      const response = await api.patch(`/matches/${matchRequest._id}/reject`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["allMatches"]);
      toast.info("Request declined");
    },
  });

  return (
    <div className="card-lift bg-surface rounded-xl border border-line p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 mb-3">
          <Avatar name={otherUser?.name} src={otherUser?.avatar} size={44} />
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-ink truncate">
              {otherUser?.name}
            </h3>
            <span className="text-[11px] font-semibold text-accent-text">
              Wants to practice with you
            </span>
          </div>
          <div className="text-xs font-bold text-accent-text bg-accent-soft px-2.5 py-1 rounded-full shrink-0">
            <span className="font-mono tabular">{Math.round(matchRequest.matchScore || 0)}%</span>
          </div>
        </div>

        {otherUser?.bio && (
          <p className="text-xs text-ink-muted line-clamp-2 mb-3 bg-subtle p-2.5 rounded-lg">
            {otherUser.bio}
          </p>
        )}

        <div className="mb-4">
          <p className="text-[11px] font-semibold text-ink-subtle uppercase tracking-wider mb-1.5">
            They offer
          </p>
          <div className="flex flex-wrap gap-1.5">
            {otherUser?.skillsOffered?.slice(0, 4).map((s, i) => (
              <span key={i} className="px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-ink-muted">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-2 pt-3 border-t border-line">
        <button
          onClick={() => acceptMutation.mutate()}
          disabled={acceptMutation.isLoading}
          className="flex-1 py-2 bg-accent hover:bg-accent-hover text-accent-fg rounded-lg text-xs font-bold transition-all disabled:opacity-50"
        >
          {acceptMutation.isLoading ? "Accepting..." : "Accept"}
        </button>
        <button
          onClick={() => rejectMutation.mutate()}
          disabled={rejectMutation.isLoading}
          className="px-4 py-2 bg-muted hover:bg-muted text-ink-muted rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
        >
          Decline
        </button>
      </div>
    </div>
  );
};

// ── Connected Card ──
const ConnectedCard = ({ match, currentUserId }) => {
  const navigate = useNavigate();
  const peer = match.userA?._id === currentUserId ? match.userB : match.userA;

  return (
    <div className="card-lift bg-surface rounded-xl border border-line p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 mb-3">
          <span className="relative">
            <Avatar name={peer?.name} src={peer?.avatar} size={44} />
            <span className="absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-surface" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-ink truncate">
              {peer?.name}
            </h3>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              Active Connection
            </span>
          </div>
          <div className="text-xs font-bold text-accent-text bg-accent-soft px-2 py-0.5 rounded-full">
            <span className="font-mono tabular">{Math.round(match.matchScore || 0)}%</span>
          </div>
        </div>

        {peer?.bio && (
          <p className="text-xs text-ink-muted line-clamp-2 mb-3">
            {peer.bio}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-line">
        <button
          onClick={() => navigate(`/chats/${match._id}`)}
          className="flex-1 py-2.5 bg-accent hover:bg-accent-hover text-accent-fg rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Open Chat</span>
        </button>
        <button
          onClick={() => navigate("/sessions")}
          className="px-3.5 py-2.5 bg-muted hover:bg-muted text-ink-muted rounded-lg text-xs font-semibold transition-all"
        >
          Schedule
        </button>
      </div>
    </div>
  );
};

// ── Skills pills row: skills that fill your gaps are highlighted ──
const SkillPillsRow = ({ label, skills, highlight = [], coverage }) => {
  const wanted = new Set((highlight || []).map((h) => h.toLowerCase()));
  const sorted = [...(skills || [])].sort(
    (a, b) => Number(wanted.has(b.toLowerCase())) - Number(wanted.has(a.toLowerCase()))
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-medium text-ink-subtle uppercase tracking-[0.06em]">{label}</span>
        {coverage !== undefined && (
          <span className="text-[10px] font-mono tabular text-ink-subtle">{coverage}% fit</span>
        )}
      </div>
      {sorted.length === 0 ? (
        <p className="text-xs text-ink-faint">No skills listed</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {sorted.slice(0, 4).map((skill, i) => {
            const hit = wanted.has(skill.toLowerCase());
            return (
              <span
                key={i}
                title={hit ? "Matches your profile" : undefined}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 ${hit ? "bg-accent-soft text-accent-text" : "bg-muted text-ink-subtle"
                  }`}
              >
                {hit && <Check className="w-3 h-3" />}
                {skill}
              </span>
            );
          })}
          {sorted.length > 4 && (
            <span className="text-[10px] font-medium text-ink-faint self-center">+{sorted.length - 4}</span>
          )}
        </div>
      )}
    </div>
  );
};

// ── Two-sided bar: how much each of you can teach the other ──
const ExchangeBar = ({ learn = 0, teach = 0 }) => (
  <div className="pt-1">
    <div className="flex items-center justify-between text-[10px] text-ink-subtle mb-1">
      <span>You learn</span>
      <span>You teach</span>
    </div>
    <div className="flex items-center gap-1" aria-label={`You learn ${learn}%, you teach ${teach}%`}>
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden flex justify-end">
        <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${Math.min(100, learn)}%` }} />
      </div>
      <span className="w-px h-3 bg-line-strong" />
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-ink-subtle transition-[width] duration-700" style={{ width: `${Math.min(100, teach)}%` }} />
      </div>
    </div>
  </div>
);

// ── Loading Skeleton ──
const LoadingGrid = () => <SkeletonList variant="card" count={6} />;

// ── Empty State ──
const EmptyState = ({ message, description, buttonText, onClick, illustration = "peers" }) => (
  <div className="max-w-lg mx-auto">
    <UIEmptyState
      illustration={illustration}
      title={message}
      description={description}
      action={
        buttonText && (
          <button
            onClick={onClick}
            className="h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium rounded-lg"
          >
            {buttonText}
          </button>
        )
      }
    />
  </div>
);

export default Matches;
