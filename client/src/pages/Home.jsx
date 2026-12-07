import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/common/Navbar";
import {
  Zap,
  Users,
  Calendar,
  Award,
  ArrowRight,
  CheckCircle2,
  Brain,
  ShieldCheck,
  Star,
  Code2
} from "lucide-react";

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      {/* Shared Navbar with Theme Switcher */}
      <Navbar variant="public" />

      {/* ── Hero Section ── */}
      <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div
          className="absolute inset-0 bg-dots pointer-events-none [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
          aria-hidden="true"
        />
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full pointer-events-none opacity-70 [background:radial-gradient(closest-side,color-mix(in_srgb,var(--accent)_14%,transparent),transparent)]"
          aria-hidden="true"
        />

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6 sm:space-y-8 stagger">

          {/* Announcement Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-line text-ink-muted text-xs sm:text-sm font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-accent badge-pulse" />
            <span>The peer-to-peer technical interview exchange</span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-ink leading-[1.1]">
            Master Tech Interviews
            <br />
            <span className="bg-accent bg-clip-text text-transparent">
              With Skilled Peers.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-base sm:text-lg lg:text-xl text-ink-muted leading-relaxed">
            Practice real technical & behavioral mock interviews. Teach skills you know to earn credits, spend credits to get interviewed, and get AI-curated question sets.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
            <button
              onClick={() => navigate(user ? "/dashboard" : "/register")}
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-accent hover:bg-accent-hover text-accent-fg font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2"
            >
              <span>{user ? "Go to Dashboard" : "Start Practicing Free"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const el = document.getElementById("how-it-works");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-surface hover:bg-muted text-ink font-semibold text-sm sm:text-base border border-line transition-all"
            >
              How It Works
            </button>
          </div>

          {/* Social Proof Tags */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs font-medium text-ink-subtle">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
              Free 3 Credits on Signup
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
              AI-Generated Questions
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
              Google Calendar & Meet Sync
            </span>
          </div>

          {/* ── Interactive Showcase Card ── */}
          <div className="pt-8 sm:pt-12 max-w-4xl mx-auto">
            <div className="bg-surface border border-line rounded-xl sm:rounded-xl p-5 sm:p-7 text-left">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-ink-subtle">
                    Live Peer Match Preview
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  94% Match Compatibility
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Candidate A */}
                <div className="p-3.5 rounded-lg bg-subtle border border-line">
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-accent text-accent-fg font-bold text-xs flex items-center justify-center">
                      U
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-ink">Uday Gundu</h4>
                      <p className="text-[10px] text-ink-subtle">Backend / DevOps</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    <span className="font-semibold text-accent-text">Offers:</span> Docker, AWS, System Design
                  </p>
                </div>

                {/* Match Exchange Center */}
                <div className="p-3.5 rounded-lg bg-accent-soft border border-accent/30 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-bold text-accent-text">
                    <span>Skill Exchange</span>
                    <Zap className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">
                    Both peers interview each other to gain hands-on practice without paying paid coaching fees.
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-2">
                    Credits auto-balanced
                  </span>
                </div>

                {/* Candidate B */}
                <div className="p-3.5 rounded-lg bg-subtle border border-line">
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-ink text-canvas font-bold text-xs flex items-center justify-center">
                      T
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-ink">Test Peer</h4>
                      <p className="text-[10px] text-ink-subtle">Full Stack / React</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    <span className="font-semibold text-accent-text">Offers:</span> React, TypeScript, DSA
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── How It Works Section ── */}
      <section id="how-it-works" className="py-16 sm:py-24 border-t border-line bg-surface transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-accent-text mb-2">
              Simple & Fair Protocol
            </h2>
            <h3 className="text-2xl sm:text-4xl font-semibold text-ink">
              How MockMeet Works
            </h3>
            <p className="text-ink-muted text-sm sm:text-base mt-3">
              A peer-driven economy where quality interview preparation is accessible to everyone.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 stagger">
            {/* Step 1 */}
            <div className="card-lift p-6 rounded-xl bg-subtle border border-line flex flex-col justify-between space-y-4">
              <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent-text flex items-center justify-center font-semibold text-base font-mono">
                1
              </div>
              <div>
                <h4 className="text-lg font-bold text-ink mb-2">
                  Match by Complementary Skills
                </h4>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Our matching engine finds candidates whose offered skills match what you want to learn, and vice versa.
                </p>
              </div>
              <span className="text-xs font-semibold text-accent-text flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>Ranked by compatibility</span>
              </span>
            </div>

            {/* Step 2 */}
            <div className="card-lift p-6 rounded-xl bg-subtle border border-line flex flex-col justify-between space-y-4">
              <div className="w-10 h-10 rounded-lg bg-muted text-ink-muted flex items-center justify-center font-semibold text-base">
                2
              </div>
              <div>
                <h4 className="text-lg font-bold text-ink mb-2">
                  Interview with AI Questions
                </h4>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Schedule sessions with one-click Google Calendar integration. AI generates tailor-made questions and hints.
                </p>
              </div>
              <span className="text-xs font-semibold text-ink-muted flex items-center gap-1">
                <Brain className="w-3.5 h-3.5" />
                <span>Gemini AI questions</span>
              </span>
            </div>

            {/* Step 3 */}
            <div className="card-lift p-6 rounded-xl bg-subtle border border-line flex flex-col justify-between space-y-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-semibold text-base">
                3
              </div>
              <div>
                <h4 className="text-lg font-bold text-ink mb-2">
                  Earn Credits & Reputation
                </h4>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Conducting an interview earns you +1 credit and boosts your verified reputation score based on peer reviews.
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified peer reviews</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Key Features Grid ── */}
      <section className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-xs font-bold uppercase tracking-wider text-accent-text mb-2">
            Built for Engineers
          </h2>
          <h3 className="text-2xl sm:text-4xl font-semibold text-ink">
            Everything You Need to Succeed
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 stagger">
          <div className="card-lift p-5 rounded-xl bg-surface border border-line">
            <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent-text flex items-center justify-center mb-3.5">
              <Code2 className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-ink mb-1">DSA & System Design</h4>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Practice coding problems, distributed systems architectures, and trade-off explanations.
            </p>
          </div>

          <div className="card-lift p-5 rounded-xl bg-surface border border-line">
            <div className="w-9 h-9 rounded-lg bg-muted text-ink-muted flex items-center justify-center mb-3.5">
              <Calendar className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-ink mb-1">Automated Scheduling</h4>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Google Calendar integration sends meeting invites and Google Meet links automatically.
            </p>
          </div>

          <div className="card-lift p-5 rounded-xl bg-surface border border-line">
            <div className="w-9 h-9 rounded-lg bg-muted text-ink-muted flex items-center justify-center mb-3.5">
              <Brain className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-ink mb-1">AI-Curated Questions</h4>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Gemini AI generates 5 tailored questions with hints specifically for the candidate&apos;s role.
            </p>
          </div>

          <div className="card-lift p-5 rounded-xl bg-surface border border-line">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3.5">
              <Star className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-ink mb-1">Detailed Scorecards</h4>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Technical, communication, and problem-solving rubrics ensure actionable constructive feedback.
            </p>
          </div>

          <div className="card-lift p-5 rounded-xl bg-surface border border-line">
            <div className="w-9 h-9 rounded-lg bg-muted text-ink-muted flex items-center justify-center mb-3.5">
              <Users className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-ink mb-1">Fair Credit Economy</h4>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              New users get 3 free credits. Help others prepare to keep your credit balance topped up indefinitely.
            </p>
          </div>

          <div className="card-lift p-5 rounded-xl bg-surface border border-line">
            <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent-text flex items-center justify-center mb-3.5">
              <Award className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-ink mb-1">Real-Time Messaging</h4>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Integrated chat inbox to discuss interview agendas and share preparation materials.
            </p>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-line py-8 text-center text-xs text-ink-subtle">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-accent flex items-center justify-center text-accent-fg font-bold text-xs">
              M
            </div>
            <span className="font-bold text-ink">MockMeet</span>
            <span>— Peer Technical Interview Platform</span>
          </div>
          <p>© {new Date().getFullYear()} MockMeet. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
