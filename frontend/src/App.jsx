import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import ConnectionBanner from './components/ConnectionBanner';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Records from './pages/Records';
import Users from './pages/Users';
import Profile from './pages/Profile';
import ChatBot from './components/ChatBot';

function Spinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--border2)] border-t-[var(--accent)]"
        aria-label="Loading"
      />
    </div>
  );
}

function RequireAuth() {
  const { user, bootstrapping } = useAuth();
  if (bootstrapping) return <Spinner />;
  if (!user) return <Navigate to="/" replace />;
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-h-screen flex-1 overflow-auto p-6 md:p-8" style={{ background: 'var(--bg)' }}>
        <Outlet />
      </main>
      <ChatBot />
    </div>
  );
}

function PublicOnly({ children }) {
  const { user, bootstrapping } = useAuth();
  if (bootstrapping) return <Spinner />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function CatchAll() {
  const { user, bootstrapping } = useAuth();
  if (bootstrapping) return <Spinner />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Navigate to="/" replace />;
}

export default function App() {
  return (
    <>
      <ConnectionBanner />
      <Routes>
        <Route
          path="/"
          element={
            <PublicOnly>
              <Login />
            </PublicOnly>
          }
        />
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="records" element={<Records />} />
          <Route path="profile" element={<Profile />} />
          <Route
            path="users"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <Users />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<CatchAll />} />
      </Routes>
    </>
  );
}
