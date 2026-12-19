import { useEffect, useState } from 'react';
import { logoutUser, verifyAuthOnLoad } from './api/authApi.js';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SetupPage from './pages/SetupPage.jsx';
import InterviewOverviewPage from './pages/InterviewOverviewPage.jsx';
import InterviewRoomPage from './pages/InterviewRoomPage.jsx';

export default function App() {
  const [auth, setAuth] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authView, setAuthView] = useState('login');
  const [page, setPage] = useState('overview');
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    verifyAuthOnLoad()
      .then((verified) => {
        setAuth(verified);
        if (!verified) setAuthView('login');
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogout() {
    await logoutUser();
    setSession(null);
    setAuth(null);
    setPage('overview');
    setAuthView('login');
  }

  function handleSessionCreated() {
    setNotice('Question preparation started. Your interview will be ready shortly.');
    setPage('overview');
  }

  function handleStartInterview(fullSession) {
    setNotice('');
    setSession(fullSession);
    setPage('room');
  }

  if (checkingAuth) {
    return (
      <div className="setup-wrapper">
        <p className="subtitle">Checking authentication...</p>
      </div>
    );
  }

  if (!auth) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onAuthSuccess={setAuth}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }
    return (
      <LoginPage
        onAuthSuccess={setAuth}
        onSwitchToRegister={() => setAuthView('register')}
      />
    );
  }

  return (
    <>
      <div className="user-bar">
        <span>{auth.name}</span>
        <button className="chip" onClick={handleLogout}>Logout</button>
      </div>
      {page === 'room' && session ? (
        <InterviewRoomPage
          initialSession={session}
          onRestart={() => {
            setSession(null);
            setPage('overview');
          }}
        />
      ) : page === 'setup' ? (
        <SetupPage
          onSessionCreated={handleSessionCreated}
          onViewOverview={() => setPage('overview')}
        />
      ) : (
        <InterviewOverviewPage
          notice={notice}
          onNewInterview={() => {
            setNotice('');
            setPage('setup');
          }}
          onStartInterview={handleStartInterview}
        />
      )}
    </>
  );
}
