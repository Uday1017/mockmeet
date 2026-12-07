import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useQuery } from "@tanstack/react-query";
import api from "../../services/api";
import {
  MessageSquare,
  Users,
  CalendarDays,
  Star,
  UserRound,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  LayoutGrid,
  Sun,
  Moon,
  ChevronRight,
  Coins,
  Search,
} from "lucide-react";
import { openCommandPalette } from "../ui/commandPaletteEvents";
import Avatar from "../ui/Avatar";

/* ── Brand mark ─────────────────────────────────────────────── */
export const Logo = ({ onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-2.5 rounded-md"
    aria-label="MockMeet home"
  >
    <span className="relative w-7 h-7 rounded-md bg-ink text-canvas flex items-center justify-center text-[13px] font-semibold tracking-tight">
      M
      <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-accent ring-2 ring-surface" />
    </span>
    <span className="text-[15px] font-semibold tracking-tight text-ink">MockMeet</span>
  </button>
);

const ThemeToggle = ({ compact = false }) => {
  const { toggleTheme, isDark } = useTheme();
  return (
    <button
      onClick={(e) => toggleTheme(e)}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Light theme" : "Dark theme"}
      className={`inline-flex items-center justify-center gap-2 rounded-md border border-line text-ink-muted hover:text-ink hover:bg-muted transition-colors ${compact ? "w-8 h-8" : "h-8 px-2.5 text-xs font-medium"
        }`}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      {!compact && <span>{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
};

const Navbar = ({ backTo, backLabel, customTitle, variant }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navListRef = useRef(null);
  const markerRef = useRef(null);
  const creditPopRef = useRef(null);
  const prevCredits = useRef(user?.credits);

  const isPublic = variant === "public" || !user;

  // Unread count for the Chats badge
  const { data: conversations = [] } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      try {
        const response = await api.get("/messages/conversations");
        return response.data.conversations || [];
      } catch {
        return [];
      }
    },
    enabled: !!user && !isPublic,
    staleTime: 10000,
  });

  const totalUnreadCount = conversations.reduce(
    (acc, curr) => acc + (curr.unreadCount || 0),
    0
  );

  const go = (path) => {
    setDrawerOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { label: "Overview", path: "/dashboard", icon: LayoutGrid },
    { label: "Discover peers", path: "/matches", icon: Users },
    {
      label: "Messages",
      path: "/chats",
      icon: MessageSquare,
      badge: totalUnreadCount,
      activeCheck: (p) => p.startsWith("/chat"),
    },
    {
      label: "Sessions",
      path: "/sessions",
      icon: CalendarDays,
      activeCheck: (p) => p.startsWith("/sessions") || p.startsWith("/questions"),
    },
    {
      label: "Feedback",
      path: "/my-feedback",
      icon: Star,
      activeCheck: (p) => p.startsWith("/my-feedback") || p.startsWith("/review"),
    },
    { label: "Profile", path: "/profile", icon: UserRound },
  ];

  const isItemActive = (item) =>
    item.activeCheck ? item.activeCheck(location.pathname) : location.pathname === item.path;

  const currentItem = navItems.find(isItemActive);

  // Slide the sidebar marker to the active item
  useLayoutEffect(() => {
    const list = navListRef.current;
    const marker = markerRef.current;
    if (!list || !marker) return;
    const activeEl = list.querySelector('[aria-current="page"]');
    if (!activeEl) {
      marker.style.opacity = "0";
      return;
    }
    marker.style.opacity = "1";
    marker.style.height = `${activeEl.offsetHeight - 16}px`;
    marker.style.transform = `translateY(${activeEl.offsetTop + 8}px)`;
  });

  // Show a short "+N" when credits go up
  useLayoutEffect(() => {
    const now = user?.credits;
    const before = prevCredits.current;
    prevCredits.current = now;
    const pop = creditPopRef.current;
    if (!pop || typeof now !== "number" || typeof before !== "number" || now <= before) return;
    pop.textContent = `+${now - before}`;
    pop.classList.remove("is-active");
    void pop.offsetWidth; // restart the animation
    pop.classList.add("is-active");
  }, [user?.credits]);
  const pageTitle = customTitle || currentItem?.label || "Overview";

  /* ── Public header (landing, logged-out) ─────────────────── */
  if (isPublic) {
    return (
      <header className="sticky top-0 z-40 bg-canvas/85 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Logo onClick={() => navigate("/")} />
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            {user ? (
              <button
                onClick={() => navigate("/dashboard")}
                className="h-8 px-3.5 rounded-md bg-ink text-canvas text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Open app
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate("/login")}
                  className="h-8 px-3 rounded-md text-sm font-medium text-ink-muted hover:text-ink hover:bg-muted transition-colors"
                >
                  Sign in
                </button>
                <button
                  onClick={() => navigate("/register")}
                  className="h-8 px-3.5 rounded-md bg-ink text-canvas text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Get started
                </button>
              </>
            )}
          </div>
        </div>
      </header>
    );
  }

  /* ── App shell: sidebar + top bar ────────────────────────── */
  const renderSidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 flex items-center justify-between border-b border-line">
        <Logo onClick={() => go("/dashboard")} />
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden w-8 h-8 rounded-md flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-muted"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
        <p className="px-2 mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
          Workspace
        </p>
        <ul ref={navListRef} className="relative space-y-0.5">
          <span
            ref={markerRef}
            aria-hidden="true"
            className="slide-indicator absolute left-0 top-0 w-[3px] rounded-r bg-accent opacity-0 z-10"
          />
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);
            return (
              <li key={item.path}>
                <button
                  onClick={() => go(item.path)}
                  aria-current={active ? "page" : undefined}
                  className={`group relative w-full h-9 px-2.5 rounded-md flex items-center gap-2.5 text-sm transition-colors ${active
                    ? "bg-muted text-ink font-medium"
                    : "text-ink-muted hover:text-ink hover:bg-subtle"
                    }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? "text-accent-text" : "text-ink-subtle group-hover:text-ink-muted"}`}
                  />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="badge-pulse min-w-5 h-5 px-1.5 rounded-full bg-accent text-accent-fg text-[11px] font-semibold font-mono flex items-center justify-center tabular">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-3 border-t border-line space-y-3">
        <div className="relative px-2.5 py-2 rounded-md bg-subtle border border-line flex items-center justify-between">
          <span ref={creditPopRef} className="credit-pop font-mono" aria-hidden="true" />
          <span className="flex items-center gap-2 text-xs text-ink-muted">
            <Coins className="w-3.5 h-3.5 text-accent-text" />
            Credits
          </span>
          <span className="text-sm font-semibold text-ink font-mono tabular">{user?.credits ?? 0}</span>
        </div>

        <div className="flex items-center gap-2.5 px-1">
          <button
            onClick={() => go("/profile")}
            className="flex-1 min-w-0 flex items-center gap-2.5 rounded-md p-1 hover:bg-subtle text-left"
          >
            <Avatar name={user?.name} src={user?.avatar} size={32} />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-ink truncate">{user?.name}</span>
              <span className="block text-xs text-ink-subtle truncate">{user?.email}</span>
            </span>
          </button>
          <button
            onClick={handleLogout}
            className="w-8 h-8 rounded-md flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-muted"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-40 bg-surface border-r border-line">
        {renderSidebar()}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-surface border-r border-line animate-fade-in">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Top bar */}
      <header className="sticky top-0 z-30 h-14 bg-canvas/85 backdrop-blur border-b border-line">
        <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden w-8 h-8 -ml-1 rounded-md flex items-center justify-center text-ink-muted hover:text-ink hover:bg-muted"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {backTo && (
              <button
                onClick={() => navigate(backTo)}
                className="h-8 px-2 rounded-md flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink hover:bg-muted"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">{backLabel || "Back"}</span>
              </button>
            )}

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="hidden sm:inline text-ink-subtle">MockMeet</span>
              <ChevronRight className="hidden sm:block w-3.5 h-3.5 text-ink-faint" />
              <span className="font-medium text-ink truncate">{pageTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openCommandPalette}
              className="h-8 pl-2.5 pr-1.5 rounded-md border border-line bg-subtle text-ink-subtle hover:text-ink hover:border-line-strong flex items-center gap-2 text-sm transition-colors"
              aria-label="Search (Ctrl K)"
            >
              <Search className="w-4 h-4" />
              <span className="hidden md:inline pr-6">Search</span>
              <kbd className="hidden sm:inline text-[10px] font-mono border border-line rounded px-1.5 py-0.5 bg-surface">Ctrl K</kbd>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;
