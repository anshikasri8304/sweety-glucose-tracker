import { useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';
import { loadSession, saveSession } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import ReadingsPage from './pages/ReadingsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';

export default function App() {
  const [session, setSession] = useState(loadSession);

  function updateSession(next) {
    saveSession(next);
    setSession(next);
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" onLogin={updateSession} />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" onLogin={updateSession} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <>
      <header>
        <strong className="brand">Sweety</strong>
        <nav>
          <NavLink to="/" end>Readings</NavLink>
          <NavLink to="/reports">Reports</NavLink>
        </nav>
        <span className="user">{session.user.name}</span>
        <button type="button" className="secondary" onClick={() => updateSession(null)}>
          Log out
        </button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<ReadingsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
