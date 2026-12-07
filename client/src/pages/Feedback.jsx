import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import Navbar from "../components/common/Navbar";
import { Star, MessageSquare, Check, ThumbsUp, ThumbsDown, Sparkles } from "lucide-react";
import { useToast } from "../components/ui/toastContext";

const STRENGTHS_SUGGESTIONS = [
  "Clear explanation",
  "Strong DSA knowledge",
  "Good problem approach",
  "Excellent communication",
  "Well structured answers",
  "Good time management",
  "Strong system design thinking",
  "Asked good clarifying questions",
];

const IMPROVEMENTS_SUGGESTIONS = [
  "Work on time complexity analysis",
  "Practice explaining thought process",
  "Improve system design basics",
  "Work on communication clarity",
  "Practice more DSA problems",
  "Improve code structure",
  "Work on behavioral answers",
  "Better edge case handling",
];

const Feedback = () => {
  const toast = useToast();
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [ratings, setRatings] = useState({
    technical: 0,
    communication: 0,
    problemSolving: 0,
    overall: 0,
  });
  const [strengths, setStrengths] = useState([]);
  const [improvements, setImprovements] = useState([]);
  const [wouldInterviewAgain, setWouldInterviewAgain] = useState(true);
  const [customStrength, setCustomStrength] = useState('');
  const [customImprovement, setCustomImprovement] = useState('');
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch session details
  const { data: sessionsData } = useQuery({
    queryKey: ["pastSessions"],
    queryFn: async () => {
      const response = await api.get("/sessions/past");
      return response.data;
    },
  });

  const session = sessionsData?.sessions?.find((s) => s._id === sessionId);

  const toggleTag = (list, setList, item) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const allRated = Object.values(ratings).every((r) => r > 0);
    if (!allRated) {
      setError("Please rate all 4 performance dimensions");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await api.post("/reviews", {
        sessionId,
        ratings,
        strengths,
        improvements,
        wouldInterviewAgain,
        comments,
      });
      toast.success("Thanks for helping your peer improve.", { title: "Feedback submitted" });
      navigate("/sessions");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit review");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Navbar */}
      <Navbar backTo="/sessions" backLabel="Sessions" customTitle="Session Review" />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Peer review rubric
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Constructive Session Feedback
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Provide transparent, actionable feedback to help your interview partner level up their skills.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Ratings */}
          <div className="bg-surface rounded-xl border border-line p-6">
            <h3 className="text-sm font-bold text-ink mb-1">
              Core Performance Dimensions
            </h3>
            <p className="text-xs text-ink-subtle mb-5">
              Rate each category on a scale from 1 to 5 stars.
            </p>
            <div className="space-y-5">
              <RatingRow
                label="Technical Depth"
                description="Code correctness, time/space complexity, data structure choices"
                value={ratings.technical}
                onChange={(v) => setRatings({ ...ratings, technical: v })}
              />
              <RatingRow
                label="Communication"
                description="Clarity of thought process, articulation, answering questions directly"
                value={ratings.communication}
                onChange={(v) => setRatings({ ...ratings, communication: v })}
              />
              <RatingRow
                label="Problem Solving"
                description="Decomposition of complex requirements, edge case analysis, debugging"
                value={ratings.problemSolving}
                onChange={(v) => setRatings({ ...ratings, problemSolving: v })}
              />
              <RatingRow
                label="Overall Preparedness"
                description="Professional demeanor, pacing, readiness for real company loops"
                value={ratings.overall}
                onChange={(v) => setRatings({ ...ratings, overall: v })}
              />
            </div>
          </div>

          {/* Strengths */}
          <div className="bg-surface rounded-xl border border-line p-6">
            <h3 className="text-sm font-bold text-ink mb-0.5">
              Key Strengths
            </h3>
            <p className="text-xs text-ink-subtle mb-4">
              Select all areas where the candidate shined, or add custom highlights.
            </p>
            <div className="flex flex-wrap gap-2 mb-3">
              {STRENGTHS_SUGGESTIONS.map((s) => {
                const isSelected = strengths.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleTag(strengths, setStrengths, s)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${isSelected
                      ? "bg-emerald-600 text-white"
                      : "bg-muted text-ink-muted hover:bg-muted"
                      }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            {/* Custom strength input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customStrength}
                onChange={(e) => setCustomStrength(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (customStrength.trim()) {
                      setStrengths([...strengths, customStrength.trim()]);
                      setCustomStrength("");
                    }
                  }
                }}
                placeholder="Add custom strength and press Enter..."
                className="flex-1 px-4 py-2 bg-subtle border border-line rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint"
              />
              <button
                type="button"
                onClick={() => {
                  if (customStrength.trim()) {
                    setStrengths([...strengths, customStrength.trim()]);
                    setCustomStrength("");
                  }
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-all"
              >
                Add
              </button>
            </div>

            {strengths.filter((s) => !STRENGTHS_SUGGESTIONS.includes(s)).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {strengths.filter((s) => !STRENGTHS_SUGGESTIONS.includes(s)).map((s) => (
                  <span key={s} className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-full text-xs font-semibold">
                    <span>{s}</span>
                    <button type="button" onClick={() => setStrengths(strengths.filter((i) => i !== s))}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Improvements */}
          <div className="bg-surface rounded-xl border border-line p-6">
            <h3 className="text-sm font-bold text-ink mb-0.5">
              Growth Areas (Constructive Recommendations)
            </h3>
            <p className="text-xs text-ink-subtle mb-4">
              Specific areas where practicing will provide the biggest ROI for interviews.
            </p>
            <div className="flex flex-wrap gap-2 mb-3">
              {IMPROVEMENTS_SUGGESTIONS.map((s) => {
                const isSelected = improvements.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleTag(improvements, setImprovements, s)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${isSelected
                      ? "bg-ink text-canvas"
                      : "bg-muted text-ink-muted hover:bg-muted"
                      }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customImprovement}
                onChange={(e) => setCustomImprovement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (customImprovement.trim()) {
                      setImprovements([...improvements, customImprovement.trim()]);
                      setCustomImprovement("");
                    }
                  }
                }}
                placeholder="Add custom recommendation and press Enter..."
                className="flex-1 px-4 py-2 bg-subtle border border-line rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint"
              />
              <button
                type="button"
                onClick={() => {
                  if (customImprovement.trim()) {
                    setImprovements([...improvements, customImprovement.trim()]);
                    setCustomImprovement("");
                  }
                }}
                className="px-4 py-2 bg-ink hover:bg-ink/85 text-canvas text-xs font-semibold rounded-lg transition-all"
              >
                Add
              </button>
            </div>

            {improvements.filter((s) => !IMPROVEMENTS_SUGGESTIONS.includes(s)).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {improvements.filter((s) => !IMPROVEMENTS_SUGGESTIONS.includes(s)).map((s) => (
                  <span key={s} className="flex items-center gap-1.5 px-3 py-1 bg-muted text-ink-muted border border-line rounded-full text-xs font-semibold">
                    <span>{s}</span>
                    <button type="button" onClick={() => setImprovements(improvements.filter((i) => i !== s))}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Would interview again */}
          <div className="bg-surface rounded-xl border border-line p-6">
            <h3 className="text-sm font-bold text-ink mb-4">
              Would you recommend interviewing with this peer again?
            </h3>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setWouldInterviewAgain(true)}
                className={`flex-1 py-3 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${wouldInterviewAgain
                  ? "bg-emerald-600 text-white"
                  : "bg-muted text-ink-muted hover:bg-muted"
                  }`}
              >
                <ThumbsUp className="w-4 h-4" />
                <span>Yes, definitely</span>
              </button>
              <button
                type="button"
                onClick={() => setWouldInterviewAgain(false)}
                className={`flex-1 py-3 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${!wouldInterviewAgain
                  ? "bg-rose-600 text-white"
                  : "bg-muted text-ink-muted hover:bg-muted"
                  }`}
              >
                <ThumbsDown className="w-4 h-4" />
                <span>Needs more preparation</span>
              </button>
            </div>
          </div>

          {/* Detailed comments */}
          <div className="bg-surface rounded-xl border border-line p-6">
            <h3 className="text-sm font-bold text-ink mb-0.5">
              Specific Notes & Advice <span className="text-ink-subtle font-normal text-xs">(optional)</span>
            </h3>
            <p className="text-xs text-ink-subtle mb-3">
              Share any specific solutions, edge cases, or suggested resources discussed during the call.
            </p>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="e.g. Excellent problem solving on the Trie question! Would recommend double-checking boundary conditions when handling empty string inputs..."
              rows={4}
              maxLength={500}
              className="w-full px-4 py-3 bg-subtle border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink placeholder:text-ink-faint resize-none"
            />
            <p className="text-xs text-ink-subtle mt-1 text-right">{comments.length}/500</p>
          </div>

          {error && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-fg font-bold py-3 rounded-lg text-sm transition-all"
          >
            {loading ? "Submitting review..." : "Submit Review & Release Credits"}
          </button>
        </form>
      </main>
    </div>
  );
};

// ── Rating Row ──
const RatingRow = ({ label, description, value, onChange }) => {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-subtle rounded-lg border border-line">
      <div className="flex-1 min-w-0">
        <p className="text-xs sm:text-sm font-bold text-ink">{label}</p>
        <p className="text-xs text-ink-subtle leading-snug">{description}</p>
      </div>
      <div className="flex gap-1 items-center shrink-0">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            className="p-1 transition-transform hover:scale-125"
          >
            <Star
              className={`w-6 h-6 transition-colors ${star <= (hovered || value)
                ? "text-amber-400 fill-amber-400"
                : "text-ink-faint"
                }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default Feedback;