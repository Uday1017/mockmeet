import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Home from './pages/Home';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Matches from './pages/Matches';
import Profile from './pages/Profile';
import Chat from './pages/Chat';
import Sessions from './pages/Sessions';
import Feedback from './pages/Feedback';
import MyFeedback from './pages/MyFeedback';
import Questions from './pages/Questions';
import Debug from './pages/Debug';
import { ToastProvider } from './components/ui/Toast';
import CommandPalette from './components/ui/CommandPalette';
import useGlobalEffects from './hooks/useGlobalEffects';

// Re-mounts on navigation so each page's content animates in.
const PageTransition = ({ children }) => {
  const location = useLocation();
  return (
    <div key={location.pathname} className="app-page">
      {children}
    </div>
  );
};

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3" role="status">
          <div className="w-7 h-7 border-2 border-line border-t-accent rounded-full animate-spin" />
          <div className="text-ink-subtle text-xs font-medium tracking-[0.08em] uppercase">Loading MockMeet</div>
        </div>
      </div>
    );
  }

  return user ? (
    <div className="lg:pl-64 min-h-screen bg-canvas">
      <PageTransition>{children}</PageTransition>
    </div>
  ) : (
    <Navigate to="/login" replace />
  );
};

const App = () => {
  useGlobalEffects();

  return (
    <ToastProvider>
      <CommandPalette />
      <Routes>
        <Route path="/" element={<PageTransition><Home /></PageTransition>} />
        <Route path="/login" element={<PageTransition><Auth /></PageTransition>} />
        <Route path="/register" element={<PageTransition><Auth /></PageTransition>} />
        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/matches" element={
          <ProtectedRoute><Matches /></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><Profile /></ProtectedRoute>
        } />
        <Route path="/chats" element={
          <ProtectedRoute><Chat /></ProtectedRoute>
        } />
        <Route path="/chats/:matchId" element={
          <ProtectedRoute><Chat /></ProtectedRoute>
        } />
        <Route path="/chat" element={
          <ProtectedRoute><Chat /></ProtectedRoute>
        } />
        <Route path="/chat/:matchId" element={
          <ProtectedRoute><Chat /></ProtectedRoute>
        } />
        <Route path="/sessions" element={
          <ProtectedRoute><Sessions /></ProtectedRoute>
        } />
        <Route path="/review/:sessionId" element={
          <ProtectedRoute><Feedback /></ProtectedRoute>
        } />
        <Route path="/my-feedback" element={
          <ProtectedRoute><MyFeedback /></ProtectedRoute>
        } />
        <Route path="/questions/:sessionId" element={
          <ProtectedRoute><Questions /></ProtectedRoute>
        } />
        <Route path="/debug" element={
          <ProtectedRoute><Debug /></ProtectedRoute>
        } />
      </Routes>
    </ToastProvider>
  );
};

export default App;
