import React from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { getSession, setSession, clearSession } from './storage';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Leads from './pages/Leads.jsx';
import Conversations from './pages/Conversations.jsx';
import WhatsApp from './pages/WhatsApp.jsx';
import Settings from './pages/Settings.jsx';
import Group from './pages/Group.jsx';
import Nav from './components/Nav.jsx';

function RequireAuth({ children }) {
  const session = getSession();
  if (!session?.token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const session = getSession();
  const navigate = useNavigate();

  function handleLogout() {
    clearSession();
    navigate('/login');
  }

  function handleSessionUpdate(data) {
    setSession(data);
    navigate('/dashboard');
  }

  return (
    <div className="app">
      {session?.token && <Nav onLogout={handleLogout} />}
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login onLogin={handleSessionUpdate} />} />
          <Route path="/register" element={<Register onRegister={handleSessionUpdate} />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/leads"
            element={
              <RequireAuth>
                <Leads />
              </RequireAuth>
            }
          />
          <Route
            path="/conversations"
            element={
              <RequireAuth>
                <Conversations />
              </RequireAuth>
            }
          />
          <Route
            path="/whatsapp"
            element={
              <RequireAuth>
                <WhatsApp />
              </RequireAuth>
            }
          />
          <Route
            path="/settings"
            element={
              <RequireAuth>
                <Settings />
              </RequireAuth>
            }
          />
          <Route
            path="/group"
            element={
              <RequireAuth>
                <Group />
              </RequireAuth>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
