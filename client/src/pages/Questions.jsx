import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import Navbar from '../components/common/Navbar';
import { Sparkles, Lightbulb, BookOpen, ArrowLeft, Info } from 'lucide-react';

const Questions = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['sessionQuestions', sessionId],
    queryFn: async () => {
      const response = await api.get(`/sessions/${sessionId}/questions`);
      return response.data;
    }
  });

  const questions = data?.questions || [];

  const topicColors = {
    'DSA': 'bg-accent-soft text-accent-text border border-accent/30',
    'System Design': 'bg-muted text-ink-muted border border-line',
    'CS Fundamentals': 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900/40',
    'Behavioral': 'bg-muted text-ink-muted border border-line',
  };

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Navbar */}
      <Navbar backTo="/sessions" backLabel="Sessions" customTitle="Interview Questions" />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-accent-text mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Ai generated interview script
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Tailored Interview Questions
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Questions synthesized according to the target role and difficulty level. Use these to conduct a rigorous, structured interview.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="bg-surface rounded-xl border border-line p-5">
                <div className="skeleton h-3 w-20 mb-3" />
                <div className="skeleton h-4 w-full mb-2" />
                <div className="skeleton h-4 w-3/4" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-sm px-4 py-3 rounded-xl">
            Failed to load AI questions for this session. Please refresh or try again later.
          </div>
        ) : (
          <div className="space-y-4 stagger">
            {questions.map((q, index) => (
              <div
                key={index}
                className="card-lift bg-surface rounded-xl border border-line p-5"
              >
                {/* Question Header */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-ink-subtle uppercase tracking-wider">
                    Question <span className="font-mono">{String(index + 1).padStart(2, "0")}</span>
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${topicColors[q.topic] || 'bg-muted text-ink-muted'
                    }`}>
                    {q.topic}
                  </span>
                </div>

                {/* Question body */}
                <p className="text-sm font-semibold text-ink mb-3 leading-relaxed">
                  {q.question}
                </p>

                {/* Hint */}
                {q.hint && (
                  <div className="bg-muted border border-line rounded-lg px-4 py-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink-muted mb-1">
                      <Lightbulb className="w-3.5 h-3.5 text-ink-muted" />
                      <span>Interviewer Solution Hint</span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">{q.hint}</p>
                  </div>
                )}
              </div>
            ))}

            {/* Guide box */}
            <div className="bg-accent-soft border border-accent/30 rounded-xl px-5 py-4 flex items-start gap-3">
              <Info className="w-5 h-5 text-accent-text shrink-0 mt-0.5" />
              <div className="text-xs text-accent-text leading-relaxed">
                <span className="font-bold block mb-1">How to utilize these questions</span>
                Share your screen with your peer or pose the questions orally one by one.
                The hints and sample complexities are private to you as the interviewer.
                These questions are deterministically cached for this session.
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Questions;
