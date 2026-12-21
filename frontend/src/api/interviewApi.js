import { getStoredAuth, refreshAccessToken } from './authApi.js';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://172.28.0.40/service/backend/api/interviews';
const AI_BASE_URL = import.meta.env.VITE_AI_BASE_URL || 'https://172.28.0.40/service/ai';

export async function fetchSpeechAudio(text) {
  const response = await fetch(`${AI_BASE_URL}/ai/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    throw new Error('Could not generate AI voice audio');
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export async function transcribeAudio(blob) {
  const formData = new FormData();
  formData.append('file', blob, 'answer.webm');
  const response = await fetch(`${AI_BASE_URL}/ai/stt`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) {
    throw new Error('Could not transcribe audio');
  }
  const data = await response.json();
  return (data?.text || '').trim();
}

async function authFetch(url, options = {}) {
  const auth = getStoredAuth();
  const headers = {
    ...(options.headers || {}),
    ...(auth?.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : {}),
  };
  let response = await fetch(url, { ...options, headers });
  if (response.status === 401 || response.status === 403) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      response = await fetch(url, {
        ...options,
        headers: { ...headers, Authorization: `Bearer ${refreshed.accessToken}` },
      });
    }
  }
  return response;
}

async function parseResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || 'Request failed');
  }
  return payload.data;
}

export async function createInterviewSession({ title, skills, jobDescription, experienceLevel, resume }) {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('skills', skills);
  formData.append('jobDescription', jobDescription);
  formData.append('experienceLevel', experienceLevel);
  formData.append('resume', resume);

  const response = await authFetch(BASE_URL, { method: 'POST', body: formData });
  return parseResponse(response);
}

export async function listInterviewSessions() {
  const response = await authFetch(BASE_URL);
  return parseResponse(response);
}

export async function getInterviewSession(sessionId) {
  const response = await authFetch(`${BASE_URL}/${sessionId}`);
  return parseResponse(response);
}

export async function getChatMessages(sessionId) {
  const response = await authFetch(`${BASE_URL}/${sessionId}/chat`);
  return parseResponse(response);
}

export async function sendChatMessage(sessionId, content) {
  const response = await authFetch(`${BASE_URL}/${sessionId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  return parseResponse(response);
}

export async function nextQuestion(sessionId) {
  const response = await authFetch(`${BASE_URL}/${sessionId}/next`, { method: 'PATCH' });
  return parseResponse(response);
}

export async function evaluateInterview(sessionId) {
  const response = await authFetch(`${BASE_URL}/${sessionId}/evaluate`, { method: 'POST' });
  return parseResponse(response);
}
