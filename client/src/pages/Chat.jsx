import { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import useSocket from "../hooks/useSocket";
import api from "../services/api";
import Navbar from "../components/common/Navbar";
import Avatar from "../components/ui/Avatar";
import UIEmptyState from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/toastContext";
import {
  MessageSquare,
  Send,
  Search,
  ArrowLeft,
  Users,
  Calendar,
  Sparkles,
  X,
  Check,
  CheckCheck,
} from "lucide-react";

const Chat = () => {
  const toast = useToast();
  const { matchId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const socket = useSocket();
  const queryClient = useQueryClient();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typingUser, setTypingUser] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // ── Fetch all conversations ──
  const {
    data: conversations = [],
    isLoading: isLoadingConversations,
  } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      try {
        const response = await api.get("/messages/conversations");
        return response.data.conversations || [];
      } catch (err) {
        console.error("Failed to fetch conversations, falling back to accepted matches:", err);
        const fallback = await api.get("/matches/accepted");
        const matches = fallback.data.matches || [];
        return matches.map((m) => {
          const otherUser =
            m.userA?._id === user?._id ? m.userB : m.userA;
          return {
            matchId: m._id,
            otherUser,
            matchScore: m.matchScore,
            status: m.status,
            lastMessage: null,
            unreadCount: 0,
            lastActivity: m.lastMessageAt || m.updatedAt || m.createdAt,
          };
        });
      }
    },
    refetchInterval: 15000,
  });

  const activeMatchId = matchId || null;

  const currentConversation = useMemo(() => {
    if (!activeMatchId) return null;
    return conversations.find((c) => c.matchId.toString() === activeMatchId.toString());
  }, [conversations, activeMatchId]);

  const otherUser = currentConversation?.otherUser;

  // ── Fetch message history for active match ──
  useEffect(() => {
    if (!activeMatchId) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      try {
        const response = await api.get(`/messages/${activeMatchId}`);
        setMessages(response.data.messages || []);

        await api.patch(`/messages/${activeMatchId}/read`);
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      }
    };

    fetchMessages();
  }, [activeMatchId, queryClient]);

  // ── Socket event handling ──
  useEffect(() => {
    if (!socket) return;

    socket.on("online:users:list", (list) => {
      setOnlineUserIds(new Set(list));
    });

    socket.on("user:online", ({ userId }) => {
      setOnlineUserIds((prev) => new Set([...prev, userId.toString()]));
    });

    socket.on("user:offline", ({ userId }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId.toString());
        return next;
      });
    });

    socket.on("new:message:notification", ({ matchId: notifMatchId, message }) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (notifMatchId === activeMatchId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        api.patch(`/messages/${activeMatchId}/read`).catch(() => { });
      }
    });

    if (activeMatchId) {
      socket.emit("join:match", activeMatchId);

      socket.on("receive:message", (message) => {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
      });

      socket.on("typing:indicator", ({ name, isTyping }) => {
        if (isTyping) {
          setTypingUser(name);
        } else {
          setTypingUser("");
        }
      });
    }

    return () => {
      if (activeMatchId) {
        socket.emit("leave:match", activeMatchId);
        socket.off("receive:message");
        socket.off("typing:indicator");
      }
      socket.off("new:message:notification");
      socket.off("online:users:list");
      socket.off("user:online");
      socket.off("user:offline");
    };
  }, [socket, activeMatchId, queryClient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!socket || !activeMatchId) return;

    socket.emit("typing", {
      matchId: activeMatchId,
      name: user?.name || "Peer",
      isTyping: true,
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing", {
        matchId: activeMatchId,
        name: user?.name || "Peer",
        isTyping: false,
      });
    }, 2000);
  };

  const sendMessage = async (presetText) => {
    const textToSend = (presetText || input).trim();
    if (!textToSend || !activeMatchId) return;

    if (!presetText) setInput("");

    if (socket) {
      socket.emit("typing", {
        matchId: activeMatchId,
        name: user?.name,
        isTyping: false,
      });
    }

    try {
      const response = await api.post(`/messages/${activeMatchId}`, {
        content: textToSend,
      });

      const newMsg = response.data.message;
      setMessages((prev) => {
        if (prev.some((m) => m._id === newMsg._id)) return prev;
        return [...prev, newMsg];
      });

      if (socket) {
        socket.emit("send:message", {
          matchId: activeMatchId,
          message: newMsg,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    } catch (error) {
      console.error("Failed to send message:", error);
      toast.error("Message not sent. Please try again.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const query = searchQuery.toLowerCase();
    return conversations.filter((c) => {
      const name = c.otherUser?.name?.toLowerCase() || "";
      const skills = (c.otherUser?.skillsOffered || []).join(" ").toLowerCase();
      const lastMsg = c.lastMessage?.content?.toLowerCase() || "";
      return name.includes(query) || skills.includes(query) || lastMsg.includes(query);
    });
  }, [conversations, searchQuery]);

  const formatTime = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    }
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  return (
    <div className="h-screen flex flex-col bg-canvas text-ink overflow-hidden font-sans transition-colors duration-200">
      {/* Top Navbar */}
      <Navbar customTitle="Chats Inbox" />

      {/* Main Chat Layout */}
      <div className="flex-1 flex overflow-hidden max-w-7xl w-full mx-auto sm:px-4 sm:py-3">
        <div className="flex-1 flex w-full bg-surface sm:rounded-xl sm:border border-line overflow-hidden">

          {/* Left Pane: Conversations List */}
          <div
            className={`w-full md:w-80 lg:w-96 flex flex-col border-r border-line bg-surface shrink-0 ${activeMatchId ? "hidden md:flex" : "flex"
              }`}
          >
            {/* Header */}
            <div className="p-4 border-b border-line bg-surface">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-ink">Conversations</h1>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-muted text-ink-muted">
                    {conversations.length}
                  </span>
                </div>
                <button
                  onClick={() => navigate("/matches")}
                  className="text-xs text-accent-text hover:text-accent-text font-semibold flex items-center gap-1 hover:underline"
                >
                  <Users className="w-3.5 h-3.5" />
                  Find Matches
                </button>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chats by name or skill..."
                  className="w-full pl-9 pr-8 py-2 bg-subtle hover:bg-muted focus:bg-surface border border-line focus:border-accent rounded-lg text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent/25 text-ink placeholder:text-ink-faint"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink-muted p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto divide-y divide-line">
              {isLoadingConversations ? (
                <div className="p-2 space-y-1" role="status">
                  <span className="sr-only">Loading conversations</span>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="p-3 flex items-center gap-3">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-2.5 w-3/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center h-full animate-fade-up">
                  <div className="mb-2">
                    <UIIllustration />
                  </div>
                  {searchQuery ? (
                    <>
                      <p className="text-sm font-semibold text-ink">No chats found</p>
                      <p className="text-xs text-ink-subtle mt-1">
                        No match for &quot;{searchQuery}&quot;
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-ink">No conversations yet</p>
                      <p className="text-xs text-ink-subtle mt-1 max-w-[220px]">
                        Connect with peers from Discover to start chatting.
                      </p>
                      <button
                        onClick={() => navigate("/matches")}
                        className="mt-4 h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium rounded-lg transition-colors"
                      >
                        Discover peers
                      </button>
                    </>
                  )}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = activeMatchId === conv.matchId.toString();
                  const peer = conv.otherUser;
                  const isPeerOnline = peer && onlineUserIds.has(peer._id?.toString());
                  const lastMsg = conv.lastMessage;
                  const isOwnLastMsg =
                    lastMsg &&
                    (lastMsg.sender?._id === user?._id ||
                      lastMsg.sender === user?._id);

                  return (
                    <div
                      key={conv.matchId}
                      onClick={() => navigate(`/chats/${conv.matchId}`)}
                      className={`p-3.5 sm:p-4 flex items-center gap-3 cursor-pointer transition-all duration-150 relative ${isSelected
                        ? "bg-accent-soft border-l-2 border-accent"
                        : "hover:bg-subtle border-l-2 border-transparent"
                        }`}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <Avatar name={peer?.name} src={peer?.avatar} size={42} />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-surface ${isPeerOnline ? "bg-emerald-500" : "bg-line-strong"
                            }`}
                          title={isPeerOnline ? "Online" : "Offline"}
                        />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3
                            className={`text-sm font-semibold truncate ${isSelected ? "text-accent-text" : "text-ink"
                              }`}
                          >
                            {peer?.name || "Mock Partner"}
                          </h3>
                          <span className="text-[11px] text-ink-subtle font-mono tabular shrink-0 ml-1">
                            {formatTime(conv.lastActivity)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-xs truncate ${conv.unreadCount > 0
                              ? "text-ink font-bold"
                              : "text-ink-subtle"
                              }`}
                          >
                            {lastMsg ? (
                              <>
                                {isOwnLastMsg && (
                                  <span className="text-ink-subtle font-normal mr-1">
                                    You:
                                  </span>
                                )}
                                {lastMsg.content}
                              </>
                            ) : (
                              <span className="text-accent-text italic">
                                Connected. Say hello.
                              </span>
                            )}
                          </p>

                          <div className="flex items-center gap-1 shrink-0">
                            {conv.matchScore && (
                              <span className="text-[10px] font-bold text-accent-text bg-accent-soft px-1.5 py-0.5 rounded-md">
                                {conv.matchScore}%
                              </span>
                            )}
                            {conv.unreadCount > 0 && (
                              <span className="badge-pulse bg-accent text-accent-fg text-[10px] font-semibold font-mono min-w-5 h-5 px-1.5 rounded-full inline-flex items-center justify-center">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Pane: Active Chat Conversation or Empty Placeholder */}
          <div
            className={`flex-1 flex flex-col bg-surface ${!activeMatchId ? "hidden md:flex" : "flex"
              }`}
          >
            {activeMatchId && otherUser ? (
              <>
                {/* Active Chat Header */}
                <div className="p-3.5 sm:p-4 bg-surface border-b border-line flex items-center justify-between z-10">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => navigate("/chats")}
                      className="md:hidden p-1.5 -ml-1 text-ink-muted hover:text-ink rounded-lg hover:bg-muted"
                      title="Back to all chats"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    <div className="relative shrink-0">
                      <Avatar name={otherUser.name} src={otherUser.avatar} size={40} />
                      {onlineUserIds.has(otherUser._id?.toString()) && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 ring-2 ring-surface rounded-full" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-ink truncate">
                          {otherUser.name}
                        </h2>
                        {currentConversation?.matchScore && (
                          <span className="text-[10px] font-bold text-accent-text bg-accent-soft px-1.5 py-0.5 rounded-md shrink-0">
                            {currentConversation.matchScore}% Match
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-ink-subtle truncate">
                        <span>
                          {onlineUserIds.has(otherUser._id?.toString()) ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Online</span>
                          ) : (
                            "Offline"
                          )}
                        </span>
                        {otherUser.skillsOffered?.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="truncate text-ink-subtle">
                              Teaches: {otherUser.skillsOffered.slice(0, 2).join(", ")}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate("/sessions")}
                      className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium bg-accent hover:bg-accent-hover text-accent-fg rounded-lg transition-colors"
                      title="Schedule a mock interview"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Schedule</span>
                    </button>
                    <button
                      onClick={() => navigate("/matches")}
                      className="h-8 text-xs text-ink-muted hover:text-ink px-3 rounded-lg border border-line hover:bg-muted transition-colors"
                    >
                      All peers
                    </button>
                  </div>
                </div>

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-10 sm:py-16 max-w-md mx-auto animate-fade-up">
                      <div className="flex justify-center mb-3">
                        <Avatar name={otherUser.name} src={otherUser.avatar} size={56} />
                      </div>
                      <h3 className="text-base font-bold text-ink">
                        You are connected with {otherUser.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-ink-subtle mt-1 mb-6">
                        Break the ice with a quick hello, or propose a mock interview slot.
                      </p>

                      <div className="flex flex-col gap-2 text-left">
                        <button
                          onClick={() => sendMessage(`Hi ${otherUser.name}, excited to connect for mock interview practice.`)}
                          className="card-lift text-xs p-3 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink text-left"
                        >
                          Hi {otherUser.name}, excited to connect for mock interview practice.
                        </button>
                        <button
                          onClick={() => sendMessage("When are you available this week for a mock session?")}
                          className="card-lift text-xs p-3 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink text-left"
                        >
                          When are you available this week for a mock session?
                        </button>
                        <button
                          onClick={() => sendMessage("What interview topics would you like to focus on together?")}
                          className="card-lift text-xs p-3 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink text-left"
                        >
                          What interview topics would you like to focus on together?
                        </button>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg, index) => {
                      const isOwn =
                        msg.sender?._id === user?._id || msg.sender === user?._id;
                      const time = new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      });

                      return (
                        <div
                          key={msg._id || index}
                          className={`flex items-end gap-2.5 ${isOwn ? "flex-row-reverse animate-msg-right" : "flex-row animate-msg-left"
                            }`}
                        >
                          {!isOwn && (
                            <Avatar name={otherUser.name} src={otherUser.avatar} size={28} />
                          )}

                          <div
                            className={`max-w-xs sm:max-w-md lg:max-w-lg flex flex-col gap-1 ${isOwn ? "items-end" : "items-start"
                              }`}
                          >
                            <div
                              className={`px-4 py-2.5 text-sm rounded-xl leading-relaxed ${isOwn
                                ? "bg-accent text-accent-fg rounded-br-sm"
                                : "bg-subtle border border-line text-ink rounded-bl-sm"
                                }`}
                            >
                              {msg.content}
                            </div>

                            <div className="flex items-center gap-1 text-[10px] text-ink-subtle font-mono tabular px-1">
                              <span>{time}</span>
                              {isOwn && (
                                <span title={msg.isRead ? "Read" : "Sent"}>
                                  {msg.isRead ? (
                                    <CheckCheck className="w-3 h-3 text-accent-text" />
                                  ) : (
                                    <Check className="w-3 h-3 text-ink-subtle" />
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Typing Indicator */}
                  {typingUser && (
                    <div className="flex items-end gap-2.5 pt-1 animate-msg-left" aria-live="polite">
                      <Avatar name={typingUser} size={28} />
                      <div className="bg-subtle border border-line rounded-xl rounded-bl-sm px-3.5 py-3">
                        <div className="flex gap-1 items-center">
                          <span className="typing-dot" />
                          <span className="typing-dot" />
                          <span className="typing-dot" />
                        </div>
                      </div>
                      <span className="sr-only">{typingUser} is typing</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input Bar */}
                <div className="p-3 sm:p-4 bg-surface border-t border-line">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <input
                      type="text"
                      value={input}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      placeholder={`Message ${otherUser.name}... (Enter to send)`}
                      className="flex-1 px-4 py-2.5 sm:py-3 bg-subtle border border-line focus:bg-surface rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent transition-all text-ink placeholder:text-ink-faint"
                    />
                    <button
                      onClick={() => sendMessage()}
                      disabled={!input.trim()}
                      className="bg-accent hover:bg-accent-hover disabled:bg-muted disabled:text-ink-subtle text-accent-fg h-11 px-4 sm:px-5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 shrink-0"
                    >
                      <span className="hidden sm:inline">Send</span>
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Empty State When No Chat is Selected */
              <div className="flex-1 flex items-center justify-center p-8 bg-surface">
                <div className="w-full max-w-md">
                  <UIEmptyState
                    illustration="messages"
                    title="Select a chat to start messaging"
                    description="Choose a conversation from the list, or find new practice partners to connect with."
                    action={
                      <>
                        <button
                          onClick={() => navigate("/matches")}
                          className="h-9 px-4 bg-accent hover:bg-accent-hover text-accent-fg text-sm font-medium rounded-lg inline-flex items-center gap-2"
                        >
                          <Users className="w-4 h-4" />
                          Discover peers
                        </button>
                        <button
                          onClick={() => navigate("/sessions")}
                          className="h-9 px-4 border border-line bg-surface hover:bg-muted text-ink text-sm font-medium rounded-lg inline-flex items-center gap-2"
                        >
                          <Calendar className="w-4 h-4 text-ink-subtle" />
                          My sessions
                        </button>
                      </>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Compact chat illustration for the conversation list
const UIIllustration = () => (
  <svg viewBox="0 0 120 96" className="w-24 h-20" aria-hidden="true" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path className="text-ink-faint" stroke="currentColor" d="M16 22a8 8 0 0 1 8-8h46a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H40l-12 10V54h-4a8 8 0 0 1-8-8z" />
    <path className="text-ink-faint" stroke="currentColor" d="M30 30h34M30 40h22" />
    <path className="text-accent" stroke="currentColor" fill="var(--surface)" d="M104 50a8 8 0 0 0-8-8H64a8 8 0 0 0-8 8v16a8 8 0 0 0 8 8h22l10 8v-8a8 8 0 0 0 8-8z" />
  </svg>
);

export default Chat;
