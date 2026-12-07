import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Sun, Moon, ArrowLeft } from "lucide-react";

const Auth = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const isRegister = location.pathname === "/register";
  const [isLoginMode, setIsLoginMode] = useState(!isRegister);

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLoginMode) {
        await login(form.email, form.password);
      } else {
        if (!form.name.trim()) {
          setError("Name is required");
          setLoading(false);
          return;
        }
        await register(form.name, form.email, form.password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center px-4 py-8 relative transition-colors duration-200">
      <div
        className="absolute inset-0 bg-dots pointer-events-none [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
        aria-hidden="true"
      />
      {/* Top Header Actions */}
      <div className="relative w-full max-w-md flex items-center justify-between mb-6">
        <button
          onClick={() => navigate("/")}
          className="text-ink-subtle hover:text-ink text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <button
          onClick={(e) => toggleTheme(e)}
          className="p-2 rounded-lg text-ink-muted hover:bg-muted transition-colors border border-line"
          title={isDark ? "Light Mode" : "Dark Mode"}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-ink-muted" />}
        </button>
      </div>

      <div className="relative w-full max-w-md animate-fade-up">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="relative w-11 h-11 rounded-lg bg-ink text-canvas flex items-center justify-center font-semibold text-lg mx-auto mb-4">
            M
            <span className="absolute -right-1 -bottom-1 w-3.5 h-3.5 rounded-full bg-accent ring-2 ring-canvas" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
            {isLoginMode ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-ink-subtle mt-1 text-xs sm:text-sm">
            {isLoginMode
              ? "Sign in to access your mock interview dashboard"
              : "Join MockMeet to start practicing with peer engineers"}
          </p>
        </div>

        {/* Card */}
        <div className="bg-surface rounded-xl border border-line p-6 sm:p-8">
          {/* Tab switcher */}
          <div className="flex rounded-lg bg-muted p-1 mb-6 border border-line">
            <button
              onClick={() => {
                setIsLoginMode(true);
                setError("");
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${isLoginMode
                ? "bg-surface text-accent-text"
                : "text-ink-subtle hover:text-ink"
                }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setIsLoginMode(false);
                setError("");
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${!isLoginMode
                ? "bg-surface text-accent-text"
                : "text-ink-subtle hover:text-ink"
                }`}
            >
              Register
            </button>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLoginMode && (
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Alex Johnson"
                  className="w-full px-4 py-2.5 rounded-lg border border-line bg-subtle text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent transition-all placeholder:text-ink-faint"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-2.5 rounded-lg border border-line bg-subtle text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent transition-all placeholder:text-ink-faint"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
                className="w-full px-4 py-2.5 rounded-lg border border-line bg-subtle text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent transition-all placeholder:text-ink-faint"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-accent hover:bg-accent-hover text-accent-fg font-bold text-sm transition-all disabled:opacity-50 mt-2"
            >
              {loading ? "Please wait..." : isLoginMode ? "Sign In" : "Create Account"}
            </button>
          </form>

          {/* Footer note */}
          {!isLoginMode && (
            <p className="text-center text-[11px] text-ink-subtle mt-4">
              By creating an account, you receive 3 free interview credits.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
