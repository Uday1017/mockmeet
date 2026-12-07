import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Navbar from '../components/common/Navbar';
import { Calendar, Video, Sparkles, CheckCircle2, ChevronRight, Plus, Star, X, CalendarClock, History } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import SegmentedTabs from '../components/ui/SegmentedTabs';
import UIEmptyState from '../components/ui/EmptyState';
import { useToast } from '../components/ui/toastContext';

const Sessions = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [showProposeForm, setShowProposeForm] = useState(false);
  const toast = useToast();

  // ── Fetch upcoming sessions ──
  const { data: upcomingData, isLoading: loadingUpcoming } = useQuery({
    queryKey: ['upcomingSessions'],
    queryFn: async () => {
      const response = await api.get('/sessions/upcoming');
      return response.data;
    }
  });

  // ── Fetch past sessions ──
  const { data: pastData, isLoading: loadingPast } = useQuery({
    queryKey: ['pastSessions'],
    queryFn: async () => {
      const response = await api.get('/sessions/past');
      return response.data;
    }
  });

  // ── Fetch accepted matches for propose form ──
  const { data: matchesData } = useQuery({
    queryKey: ['acceptedMatches'],
    queryFn: async () => {
      const response = await api.get('/matches/accepted');
      return response.data;
    }
  });

  // ── Confirm session ──
  const confirmSession = useMutation({
    mutationFn: async (sessionId) => {
      const response = await api.patch(`/sessions/${sessionId}/confirm`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['upcomingSessions']);
      queryClient.invalidateQueries(['pastSessions']);
      toast.success('Session confirmed');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not confirm the session'),
  });

  // ── Cancel session ──
  const cancelSession = useMutation({
    mutationFn: async (sessionId) => {
      const response = await api.patch(`/sessions/${sessionId}/cancel`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['upcomingSessions']);
      queryClient.invalidateQueries(['pastSessions']);
      toast.info('Session cancelled');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not cancel the session'),
  });

  const upcoming = upcomingData?.sessions || [];
  const past = pastData?.sessions || [];
  const matches = matchesData?.matches || [];

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Navbar */}
      <Navbar customTitle="Sessions" />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text mb-2">
              <Calendar className="w-3.5 h-3.5" />
              Mock interview schedule
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Interview sessions
            </h1>
            <p className="text-sm text-ink-muted mt-1">
              Schedule, track, and join live video mock interviews with your matched peers.
            </p>
          </div>
          <button
            onClick={() => setShowProposeForm(true)}
            className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium h-10 px-4 rounded-lg transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Propose session</span>
          </button>
        </div>

        {/* Propose Modal */}
        {showProposeForm && (
          <ProposeSessionForm
            matches={matches}
            userId={user?._id}
            onClose={() => setShowProposeForm(false)}
            onSuccess={() => {
              setShowProposeForm(false);
              queryClient.invalidateQueries(['upcomingSessions']);
              toast.success('Session proposed. Your peer will be asked to confirm.', { title: 'Request sent' });
            }}
          />
        )}

        <SegmentedTabs
          className="mb-6"
          value={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'upcoming', label: 'Upcoming', icon: CalendarClock, count: upcoming.length },
            { id: 'past', label: 'Past sessions', icon: History, count: past.length },
          ]}
        />

        {/* Tab Content */}
        {activeTab === 'upcoming' && (
          <>
            {loadingUpcoming ? (
              <LoadingList />
            ) : upcoming.length === 0 ? (
              <EmptyState
                illustration="sessions"
                message="No upcoming sessions scheduled"
                description="Connect with a matched peer and propose a practice interview time slot."
                buttonText="Propose New Session"
                onClick={() => setShowProposeForm(true)}
              />
            ) : (
              <div className="space-y-4 stagger">
                {upcoming.map(session => (
                  <SessionCard
                    key={session._id}
                    session={session}
                    currentUserId={user?._id}
                    onConfirm={() => confirmSession.mutate(session._id)}
                    onCancel={() => cancelSession.mutate(session._id)}
                    onReview={() => navigate(`/review/${session._id}`)}
                    onViewQuestions={() => navigate(`/questions/${session._id}`)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'past' && (
          <>
            {loadingPast ? (
              <LoadingList />
            ) : past.length === 0 ? (
              <EmptyState
                illustration="feedback"
                message="No past sessions found"
                description="Completed mock interviews and mutual feedback reviews will be stored here."
              />
            ) : (
              <div className="space-y-4 stagger">
                {past.map(session => (
                  <SessionCard
                    key={session._id}
                    session={session}
                    currentUserId={user?._id}
                    isPast={true}
                    onReview={() => navigate(`/review/${session._id}`)}
                    onViewQuestions={() => navigate(`/questions/${session._id}`)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

// ── Propose session form modal ──
const ProposeSessionForm = ({ matches, userId, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    matchId: '',
    scheduledAt: '',
    duration: 60,
    targetRole: '',
    difficulty: 'medium',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post('/sessions', form);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to propose session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-surface border border-line rounded-xl p-6 w-full max-w-md animate-fade-in text-ink">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-accent-text" />
            <h3 className="text-lg font-bold">Propose a Session</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-muted"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Select match */}
          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Select Connected Peer
            </label>
            <select
              value={form.matchId}
              onChange={(e) => setForm({ ...form, matchId: e.target.value })}
              required
              className="w-full px-4 py-2.5 bg-subtle border border-line rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink"
            >
              <option value="">Choose a match...</option>
              {matches.map(match => {
                const other = match.userA?._id === userId ? match.userB : match.userA;
                return (
                  <option key={match._id} value={match._id}>
                    {other?.name} ({match.matchScore}% match)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Date and time */}
          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Date & Time
            </label>
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              required
              className="w-full px-4 py-2.5 bg-subtle border border-line rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink"
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Duration (minutes)
            </label>
            <select
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) })}
              className="w-full px-4 py-2.5 bg-subtle border border-line rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink"
            >
              <option value={30}>30 minutes (Quick Mock)</option>
              <option value={45}>45 minutes (Standard Technical)</option>
              <option value={60}>60 minutes (Comprehensive Mock)</option>
              <option value={90}>90 minutes (System Design + Coding)</option>
            </select>
          </div>

          {/* Target role */}
          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Target Role
            </label>
            <input
              type="text"
              value={form.targetRole}
              onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
              placeholder="e.g. SDE-1, Backend Engineer"
              className="w-full px-4 py-2.5 bg-subtle border border-line rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent text-ink"
            />
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Difficulty
            </label>
            <div className="flex gap-2">
              {['easy', 'medium', 'hard'].map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setForm({ ...form, difficulty: d })}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize transition-all ${form.difficulty === d
                    ? 'bg-accent text-accent-fg'
                    : 'bg-muted text-ink-muted hover:bg-muted'
                    }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs px-3.5 py-2.5 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-fg font-semibold py-2.5 rounded-lg text-sm transition-all"
          >
            {loading ? 'Submitting proposal...' : 'Propose Session'}
          </button>
        </form>
      </div>
    </div>
  );
};

// ── Session Card Component ──
const SessionCard = ({ session, currentUserId, isPast, onConfirm, onCancel, onReview, onViewQuestions }) => {
  const isInterviewer = session.interviewer?._id === currentUserId;
  const otherUser = isInterviewer ? session.interviewee : session.interviewer;

  const scheduledDate = new Date(session.scheduledAt);
  const dateStr = scheduledDate.toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  });
  const timeStr = scheduledDate.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit'
  });

  const statusColors = {
    scheduled: 'bg-muted text-ink-muted border border-line',
    completed: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900/40',
    cancelled: 'bg-muted text-ink-subtle border border-line',
    'no-show': 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40',
  };

  const difficultyColors = {
    easy: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
    medium: 'bg-muted text-ink-muted',
    hard: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300',
  };

  const hasConfirmed = isInterviewer
    ? session.interviewerConfirmed
    : session.intervieweeConfirmed;

  return (
    <div className="card-lift bg-surface rounded-xl border border-line p-5">
      <div className="flex items-start justify-between gap-4">
        {/* User Info */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex w-12 h-12 rounded-lg border border-line bg-subtle flex-col items-center justify-center shrink-0 leading-none">
            <span className="text-[9px] font-medium uppercase tracking-[0.08em] text-accent-text">
              {new Date(session.scheduledAt).toLocaleDateString('en-IN', { month: 'short' })}
            </span>
            <span className="text-lg font-semibold text-ink font-mono tabular mt-0.5">
              {new Date(session.scheduledAt).getDate()}
            </span>
          </div>
          <Avatar name={otherUser?.name} src={otherUser?.avatar} size={40} />
          <div>
            <h3 className="text-sm font-semibold text-ink">
              {otherUser?.name}
            </h3>
            <p className="text-xs text-ink-subtle">
              {isInterviewer ? 'You are interviewing them' : 'They are interviewing you'}
            </p>
          </div>
        </div>

        {/* Status Badge */}
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${statusColors[session.status]}`}>
          {session.status}
        </span>
      </div>

      {/* Details Grid */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-subtle p-3 rounded-lg border border-line">
        <Detail label="Date" value={dateStr} />
        <Detail label="Time" value={timeStr} />
        <Detail label="Duration" value={`${session.duration} min`} />
        <Detail
          label="Difficulty"
          value={session.difficulty}
          valueClass={`capitalize px-2 py-0.5 rounded-full text-xs font-semibold ${difficultyColors[session.difficulty]}`}
        />
      </div>

      {session.targetRole && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-ink-subtle">Target role:</span>
          <span className="font-semibold text-ink bg-muted px-2 py-0.5 rounded-md">
            {session.targetRole}
          </span>
        </div>
      )}

      {/* Meet Link */}
      {session.meetLink && (
        <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
          <span className="text-xs text-ink-subtle flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-emerald-500" />
            Live video meeting ready
          </span>
          <a
            href={session.meetLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-accent-text hover:text-accent-text hover:underline"
          >
            <span>Join Meeting</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Actions for Scheduled Sessions */}
      {!isPast && session.status === 'scheduled' && (
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-line">
          {hasConfirmed ? (
            <span className="h-9 px-3 rounded-lg bg-accent-soft text-accent-text text-xs font-medium inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 animate-check" />
              You confirmed
            </span>
          ) : (
            <button
              onClick={onConfirm}
              className="h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirm session
            </button>
          )}
          <button
            onClick={onViewQuestions}
            className="h-9 px-4 border border-line bg-surface hover:bg-muted text-ink text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-accent-text" />
            AI questions
          </button>
          <button
            onClick={onCancel}
            className="h-9 px-3 ml-auto text-ink-subtle hover:text-red-600 dark:hover:text-red-400 text-sm font-medium rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Review button for completed sessions */}
      {isPast && session.status === 'completed' && (
        <div className="mt-4 pt-3 border-t border-line flex items-center gap-2">
          <button
            onClick={onReview}
            className="h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5"
          >
            <Star className="w-4 h-4" />
            Give feedback
          </button>
          {onViewQuestions && (
            <button
              onClick={onViewQuestions}
              className="h-9 px-4 border border-line bg-surface hover:bg-muted text-ink text-sm font-medium rounded-lg transition-colors"
            >
              View questions
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// ── Detail Item ──
const Detail = ({ label, value, valueClass }) => (
  <div>
    <p className="text-[10px] uppercase font-bold tracking-wider text-ink-subtle mb-0.5">{label}</p>
    {valueClass ? (
      <span className={valueClass}>{value}</span>
    ) : (
      <p className="text-xs font-semibold text-ink font-mono tabular">{value}</p>
    )}
  </div>
);

// ── Skeleton Loader ──
const LoadingList = () => (
  <div className="space-y-4" role="status">
    <span className="sr-only">Loading sessions</span>
    {[1, 2].map((i) => (
      <div key={i} className="bg-surface rounded-xl border border-line p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="skeleton w-10 h-10 rounded-full" />
          <div className="space-y-2 flex-1">
            <div className="skeleton h-3 w-32" />
            <div className="skeleton h-2.5 w-24" />
          </div>
          <div className="skeleton h-6 w-20 rounded-full" />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((j) => (
            <div key={j} className="skeleton h-10" />
          ))}
        </div>
      </div>
    ))}
  </div>
);

// ── Empty State ──
const EmptyState = ({ message, description, buttonText, onClick, illustration = 'sessions' }) => (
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

export default Sessions;
