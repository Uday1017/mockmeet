import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  LayoutGrid,
  Users,
  MessageSquare,
  CalendarDays,
  Star,
  UserRound,
  Plus,
  SunMoon,
  CornerDownLeft,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Avatar from "./Avatar";
import { OPEN_PALETTE_EVENT } from "./commandPaletteEvents";


const PAGES = [
  { label: "Overview", path: "/dashboard", icon: LayoutGrid, keywords: "dashboard home stats" },
  { label: "Discover peers", path: "/matches", icon: Users, keywords: "matches find partners connect" },
  { label: "Messages", path: "/chats", icon: MessageSquare, keywords: "chat inbox" },
  { label: "Sessions", path: "/sessions", icon: CalendarDays, keywords: "schedule interviews upcoming past" },
  { label: "Feedback received", path: "/my-feedback", icon: Star, keywords: "reviews ratings" },
  { label: "Profile settings", path: "/profile", icon: UserRound, keywords: "skills roles bio account" },
];

const CommandPalette = () => {
  const { user } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const { data: accepted = [] } = useQuery({
    queryKey: ["acceptedMatches"],
    queryFn: async () => {
      const response = await api.get("/matches/accepted");
      return response.data;
    },
    enabled: open && !!user,
    select: (d) => d?.matches || [],
  });

  // Keyboard shortcut and programmatic open
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuery("");
        setActive(0);
        setOpen((o) => !o);
      }
    };
    const onOpen = () => {
      setQuery("");
      setActive(0);
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (text) => !q || text.toLowerCase().includes(q);

    const pages = PAGES.filter((p) => match(`${p.label} ${p.keywords}`)).map((p) => ({
      group: "Go to",
      id: `page-${p.path}`,
      label: p.label,
      icon: <p.icon className="w-4 h-4" />,
      run: () => navigate(p.path),
    }));

    const actions = [
      {
        label: "Propose a session",
        keywords: "new schedule book",
        icon: <Plus className="w-4 h-4" />,
        run: () => navigate("/sessions"),
      },
      {
        label: isDark ? "Switch to light theme" : "Switch to dark theme",
        keywords: "theme dark light mode appearance",
        icon: <SunMoon className="w-4 h-4" />,
        run: () => toggleTheme(),
      },
    ]
      .filter((a) => match(`${a.label} ${a.keywords}`))
      .map((a, i) => ({ group: "Actions", id: `action-${i}`, ...a }));

    const peers = accepted
      .map((m) => {
        const peer = m.userA?._id === user?._id ? m.userB : m.userA;
        return { m, peer };
      })
      .filter(({ peer }) => peer && match(`${peer.name} ${(peer.skillsOffered || []).join(" ")}`))
      .slice(0, 6)
      .map(({ m, peer }) => ({
        group: "Message a peer",
        id: `peer-${m._id}`,
        label: peer.name,
        hint: (peer.skillsOffered || []).slice(0, 2).join(", "),
        icon: <Avatar name={peer.name} src={peer.avatar} size={20} />,
        run: () => navigate(`/chats/${m._id}`),
      }));

    return [...pages, ...actions, ...peers];
  }, [query, accepted, user, navigate, isDark, toggleTheme]);

  const close = () => setOpen(false);

  const runItem = (item) => {
    close();
    item?.run();
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (items.length ? (a + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (items.length ? (a - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runItem(items[active]);
    }
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open || !user) return null;

  let lastGroup = null;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command menu">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={close} aria-hidden="true" />
      <div className="relative w-full max-w-lg rounded-xl border border-line bg-surface shadow-[0_24px_60px_rgba(0,0,0,0.25)] overflow-hidden animate-toast">
        <div className="flex items-center gap-3 px-4 h-12 border-b border-line">
          <Search className="w-4 h-4 text-ink-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search pages, actions or peers..."
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
            aria-label="Search commands"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
            aria-activedescendant={items[active] ? `cmd-${items[active].id}` : undefined}
          />
          <kbd className="text-[10px] font-mono text-ink-subtle border border-line rounded px-1.5 py-0.5">Esc</kbd>
        </div>

        <ul id="command-list" ref={listRef} role="listbox" className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-ink-subtle">No results for "{query}"</li>
          )}
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <li key={item.id} role="presentation">
                {header && (
                  <p className="px-2 pt-2 pb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">{header}</p>
                )}
                <button
                  id={`cmd-${item.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => runItem(item)}
                  className={`w-full h-10 px-2.5 rounded-md flex items-center gap-3 text-sm text-left transition-colors ${i === active ? "bg-muted text-ink" : "text-ink-muted"
                    }`}
                >
                  <span className={i === active ? "text-accent-text" : "text-ink-subtle"}>{item.icon}</span>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="text-xs text-ink-faint truncate max-w-[40%]">{item.hint}</span>}
                  {i === active && <CornerDownLeft className="w-3.5 h-3.5 text-ink-subtle" />}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between px-4 h-9 border-t border-line bg-subtle text-[11px] text-ink-subtle">
          <span className="flex items-center gap-3">
            <span><kbd className="font-mono">Up</kbd> / <kbd className="font-mono">Down</kbd> to move</span>
            <span><kbd className="font-mono">Enter</kbd> to open</span>
          </span>
          <span className="font-mono">Ctrl K</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
