import { useState } from 'react';
import { createInterviewSession } from '../api/interviewApi.js';
import { EXPERIENCE_LEVELS, SUGGESTED_SKILLS } from '../utils/constants.js';

export default function SetupPage({ onSessionCreated, onViewOverview }) {
  const [title, setTitle] = useState('');
  const [skills, setSkills] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [experienceLevel, setExperienceLevel] = useState(EXPERIENCE_LEVELS[1]);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function addSkillChip(skill) {
    const current = skills.split(',').map((s) => s.trim()).filter(Boolean);
    if (!current.includes(skill)) {
      setSkills([...current, skill].join(', '));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!resume) {
      setError('Please upload your resume (PDF, DOCX, or TXT).');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const session = await createInterviewSession({ title, skills, jobDescription, experienceLevel, resume });
      onSessionCreated(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="setup-wrapper">
      <form className="card setup-form" onSubmit={handleSubmit}>
        <h1>Mock Interview Organizer</h1>
        <p className="subtitle">Free AI-powered interview with top 20 tailored questions</p>

        <label>Interview Title</label>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Java Backend Developer - Round 1"
        />

        <label>Skills</label>
        <input
          required
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          placeholder="Java, Spring Boot, React.js, PostgreSQL"
        />
        <div className="chips">
          {SUGGESTED_SKILLS.map((skill) => (
            <button type="button" key={skill} className="chip" onClick={() => addSkillChip(skill)}>
              + {skill}
            </button>
          ))}
        </div>

        <label>Experience Level</label>
        <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
          {EXPERIENCE_LEVELS.map((level) => (
            <option key={level} value={level}>{level}</option>
          ))}
        </select>

        <label>Job Description</label>
        <textarea
          required
          rows={5}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the target job description here..."
        />

        <label>Upload Resume (PDF, DOCX, or TXT)</label>
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => setResume(e.target.files?.[0] || null)}
        />

        {error && <p className="error-text">{error}</p>}

        <button type="submit" className="primary-btn full" disabled={loading}>
          {loading ? 'Submitting Request...' : 'Start Mock Interview'}
        </button>
        <p className="auth-switch">
          <button type="button" className="link-btn" onClick={onViewOverview}>
            Go to Interview Overview
          </button>
        </p>
      </form>
    </div>
  );
}
