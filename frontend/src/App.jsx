import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logoutUser, verifyAuthOnLoad } from './api/authApi.js';
import AppRoutes from './routes.jsx';

export default function App() {
  const [auth, setAuth] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    verifyAuthOnLoad()
      .then((verified) => setAuth(verified))
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogout() {
    await logoutUser();
    setAuth(null);
    navigate('/login', { replace: true });
  }

  function handleAuthSuccess(authData) {
    setAuth(authData);
    navigate('/interviews', { replace: true });
  }

  if (checkingAuth) {
    return (
      <div className="setup-wrapper">
        <p className="subtitle">Checking authentication...</p>
      </div>
    );
  }

  return (
    <>
      {auth && (
        <div className="user-bar">
          <span className="brand-name">Dhainwe</span>
          <span>{auth.name}</span>
          <button className="chip" onClick={handleLogout}>Logout</button>
        </div>
      )}
      <AppRoutes
        auth={auth}
        notice={notice}
        setNotice={setNotice}
        onAuthSuccess={handleAuthSuccess}
      />
    </>
  );
}
