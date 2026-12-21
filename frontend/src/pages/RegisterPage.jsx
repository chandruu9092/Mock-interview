import { useState } from 'react';
import { registerUser } from '../api/authApi.js';

export default function RegisterPage({ onAuthSuccess, onSwitchToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const auth = await registerUser({ name, email, password, confirmPassword });
      onAuthSuccess(auth);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="setup-wrapper">
      <form className="card setup-form" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p className="subtitle">Join Dhainwe — free AI-powered mock interviews</p>

        <label>Full Name</label>
        <input required value={name} onChange={(e) => setName(e.target.value)} />

        <label>Email</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />

        <label>Password (min 6 characters)</label>
        <input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />

        <label>Confirm Password</label>
        <input
          type="password"
          minLength={6}
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        {error && <p className="error-text">{error}</p>}

        <button type="submit" className="primary-btn full" disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </button>

        <p className="auth-switch">
          Already have an account?{' '}
          <button type="button" className="link-btn" onClick={onSwitchToLogin}>
            Login
          </button>
        </p>
      </form>
    </div>
  );
}
