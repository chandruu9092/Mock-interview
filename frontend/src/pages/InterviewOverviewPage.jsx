import { useEffect, useState } from 'react';
import { getInterviewSession, listInterviewSessions } from '../api/interviewApi.js';

export default function InterviewOverviewPage({ notice, onNewInterview, onStartInterview }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSessions() {
    try {
      const data = await listInterviewSessions();
      setSessions(data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    const hasActiveJob = sessions.some((s) => s.status === 'PENDING' || s.status === 'IN_PROCESS');
    if (!hasActiveJob) return undefined;
    const timer = setInterval(loadSessions, 4000);
    return () => clearInterval(timer);
  }, [sessions]);

  async function handleStart(sessionId) {
    const fullSession = await getInterviewSession(sessionId);
    onStartInterview(fullSession);
  }

  return (
    <div className="overview-wrapper">
      <div className="card overview-card">
        <div className="overview-header">
          <div>
            <h1>Interview Overview</h1>
            <p className="subtitle">Track your interview question preparation status</p>
          </div>
          <button className="primary-btn" onClick={onNewInterview}>
            + New Interview
          </button>
        </div>

        {notice && <p className="notice-banner">{notice}</p>}
        {error && <p className="error-text">{error}</p>}

        {loading ? (
          <p className="subtitle">Loading interviews...</p>
        ) : sessions.length === 0 ? (
          <p className="subtitle">No interviews requested yet. Click &ldquo;+ New Interview&rdquo; to start.</p>
        ) : (
          <div className="table-scroll">
            <table className="overview-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Skills</th>
                  <th>Experience</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}</td>
                    <td>{item.skills}</td>
                    <td>{item.experienceLevel}</td>
                    <td>
                      <span className={`status-pill status-${item.status.toLowerCase()}`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                    <td>
                      {item.status === 'SUCCESS' ? (
                        <button className="primary-btn small" onClick={() => handleStart(item.id)}>
                          Start
                        </button>
                      ) : item.status === 'FAILED' ? (
                        <span className="error-text" title={item.errorMessage || ''}>Failed</span>
                      ) : (
                        <span className="muted-text">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
