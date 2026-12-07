import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import Navbar from '../components/common/Navbar';
import { Star, ThumbsUp, ThumbsDown, Award, Calendar, CheckCircle2 } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import UIEmptyState from '../components/ui/EmptyState';

const MyFeedback = () => {
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['myReviews'],
    queryFn: async () => {
      const response = await api.get('/reviews/mine');
      return response.data;
    }
  });

  const reviews = data?.reviews || [];

  // Average per rubric category across all reviews
  const categories = [
    { key: 'technical', label: 'Technical depth' },
    { key: 'communication', label: 'Communication' },
    { key: 'problemSolving', label: 'Problem solving' },
    { key: 'overall', label: 'Preparedness' },
  ];
  const withRatings = reviews.filter((r) => r.ratings);
  const avgOf = (key) =>
    withRatings.length ? withRatings.reduce((sum, r) => sum + (r.ratings[key] || 0), 0) / withRatings.length : 0;
  const categoryAverages = categories.map((c) => ({ ...c, value: avgOf(c.key) }));
  const overallAverage = categoryAverages.reduce((a, c) => a + c.value, 0) / categories.length;

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Navbar */}
      <Navbar customTitle="Feedback Received" />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text mb-2">
            <Award className="w-3.5 h-3.5" />
            Interview performance
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Feedback received
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Analyze reviews and rubric ratings from peers who have interviewed you.
          </p>
        </div>

        {isLoading ? (
          <LoadingList />
        ) : reviews.length === 0 ? (
          <UIEmptyState
            illustration="feedback"
            title="No feedback yet"
            description="Complete a scheduled mock interview and your interviewer's rubric evaluation will appear here."
            action={
              <button
                onClick={() => navigate("/sessions")}
                className="h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium rounded-lg"
              >
                Go to my sessions
              </button>
            }
          />
        ) : (
          <div className="space-y-4">
            {/* Summary */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 grid sm:grid-cols-[auto_1fr] gap-6 items-center">
              <div className="sm:pr-6 sm:border-r border-line">
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">Average rating</p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <AnimatedNumber value={overallAverage} decimals={1} className="text-4xl font-semibold text-ink" />
                  <span className="text-sm text-ink-subtle font-mono">/ 5</span>
                </div>
                <p className="text-xs text-ink-subtle mt-1">
                  From <span className="font-mono">{withRatings.length}</span> review{withRatings.length === 1 ? '' : 's'}
                </p>
              </div>
              <div className="space-y-2.5">
                {categoryAverages.map((c) => (
                  <div key={c.key} className="grid grid-cols-[120px_1fr_36px] items-center gap-3 text-xs">
                    <span className="text-ink-muted">{c.label}</span>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent origin-left animate-fade-in"
                        style={{ width: `${(c.value / 5) * 100}%` }}
                      />
                    </div>
                    <span className="font-mono tabular text-ink text-right">{c.value.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="space-y-4 stagger">
              {reviews.map((review) => (
                <FeedbackCard key={review._id} review={review} />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const FeedbackCard = ({ review }) => {
  const date = new Date(review.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  const avgRating = (
    (review.ratings.technical +
      review.ratings.communication +
      review.ratings.problemSolving +
      review.ratings.overall) / 4
  ).toFixed(1);

  return (
    <div className="card-lift bg-surface rounded-xl border border-line p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar name={review.reviewer?.name} src={review.reviewer?.avatar} size={40} />
          <div>
            <h3 className="text-sm font-bold text-ink">
              {review.reviewer?.name || "Peer Reviewer"}
            </h3>
            <p className="text-xs text-ink-subtle">{date}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 text-lg font-semibold text-ink">
            <span className="font-mono tabular">{avgRating}</span>
            <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
          </div>
          <p className="text-[11px] font-semibold text-ink-subtle uppercase tracking-wider">
            Overall
          </p>
        </div>
      </div>

      {/* Session Info */}
      {review.sessionId?.targetRole && (
        <div className="bg-subtle rounded-lg px-3.5 py-2 text-xs text-ink-muted border border-line">
          Target Role: <span className="font-semibold text-ink">{review.sessionId.targetRole}</span>
        </div>
      )}

      {/* Ratings breakdown */}
      <div className="grid grid-cols-2 gap-2.5">
        <RatingItem label="Technical Depth" value={review.ratings.technical} />
        <RatingItem label="Communication" value={review.ratings.communication} />
        <RatingItem label="Problem Solving" value={review.ratings.problemSolving} />
        <RatingItem label="Preparedness" value={review.ratings.overall} />
      </div>

      {/* Strengths */}
      {review.strengths?.length > 0 && (
        <div>
          <p className="text-xs font-bold text-ink-muted mb-2 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Strengths Observed
          </p>
          <div className="flex flex-wrap gap-1.5">
            {review.strengths.map((s, i) => (
              <span key={i} className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 rounded-full text-xs font-semibold">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Improvements */}
      {review.improvements?.length > 0 && (
        <div>
          <p className="text-xs font-bold text-ink-muted mb-2 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-ink-subtle" /> Growth Opportunities
          </p>
          <div className="flex flex-wrap gap-1.5">
            {review.improvements.map((s, i) => (
              <span key={i} className="px-3 py-1 bg-muted text-ink-muted border border-line rounded-full text-xs font-semibold">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Comments */}
      {review.comments && (
        <div className="bg-subtle rounded-lg px-4 py-3 border border-line">
          <p className="text-xs font-bold text-ink-muted mb-1">Interviewer Notes</p>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{review.comments}</p>
        </div>
      )}

      {/* Would interview again */}
      <div className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 ${review.wouldInterviewAgain
        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60'
        : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60'
        }`}>
        {review.wouldInterviewAgain ? (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Reviewer indicated they would gladly interview with you again</span>
          </>
        ) : (
          <>
            <span>Needs more practice before ready for production loops</span>
          </>
        )}
      </div>
    </div>
  );
};

const RatingItem = ({ label, value }) => (
  <div className="bg-subtle rounded-lg px-3 py-2 border border-line">
    <p className="text-[10px] uppercase font-bold tracking-wider text-ink-subtle mb-1">{label}</p>
    <div className="flex gap-1 items-center">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${star <= value
            ? 'text-amber-400 fill-amber-400'
            : 'text-ink-faint'
            }`}
        />
      ))}
      <span className="text-xs font-bold text-ink-muted ml-1.5">{value}/5</span>
    </div>
  </div>
);

const LoadingList = () => (
  <div className="space-y-4" role="status">
    <span className="sr-only">Loading feedback</span>
    {[1, 2].map((i) => (
      <div key={i} className="bg-surface rounded-xl border border-line p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="skeleton w-10 h-10 rounded-full" />
          <div className="space-y-2 flex-1">
            <div className="skeleton h-3 w-28" />
            <div className="skeleton h-2.5 w-20" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((j) => (
            <div key={j} className="skeleton h-12" />
          ))}
        </div>
      </div>
    ))}
  </div>
);

export default MyFeedback;
