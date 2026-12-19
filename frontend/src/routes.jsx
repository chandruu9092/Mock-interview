import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SetupPage from './pages/SetupPage.jsx';
import InterviewOverviewPage from './pages/InterviewOverviewPage.jsx';
import InterviewRoomPage from './pages/InterviewRoomPage.jsx';

export default function AppRoutes({ auth, notice, setNotice, onAuthSuccess }) {
  const navigate = useNavigate();

  function handleSessionCreated() {
    setNotice('Question preparation started. Your interview will be ready shortly.');
    navigate('/interviews');
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          auth ? (
            <Navigate to="/interviews" replace />
          ) : (
            <LoginPage
              onAuthSuccess={onAuthSuccess}
              onSwitchToRegister={() => navigate('/register')}
            />
          )
        }
      />
      <Route
        path="/register"
        element={
          auth ? (
            <Navigate to="/interviews" replace />
          ) : (
            <RegisterPage
              onAuthSuccess={onAuthSuccess}
              onSwitchToLogin={() => navigate('/login')}
            />
          )
        }
      />
      <Route
        path="/interviews"
        element={
          auth ? (
            <InterviewOverviewPage
              notice={notice}
              onNewInterview={() => {
                setNotice('');
                navigate('/interviews/new');
              }}
              onStartInterview={(fullSession) => {
                setNotice('');
                navigate(`/interviews/${fullSession.id}`);
              }}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/interviews/new"
        element={
          auth ? (
            <SetupPage
              onSessionCreated={handleSessionCreated}
              onViewOverview={() => navigate('/interviews')}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/interviews/:id"
        element={
          auth ? (
            <InterviewRoomPage onRestart={() => navigate('/interviews')} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to={auth ? '/interviews' : '/login'} replace />} />
    </Routes>
  );
}
