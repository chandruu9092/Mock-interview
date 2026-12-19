const AUTH_URL = import.meta.env.VITE_AUTH_BASE_URL || 'https://172.28.0.40/service/backend/api/auth';
const STORAGE_KEY = 'mock_interview_auth';

export function getStoredAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveAuth(auth) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  localStorage.setItem('accessToken', auth.accessToken);
  localStorage.setItem('refreshToken', auth.refreshToken);
}

export function clearAuth() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

export function isAccessTokenExpired(token) {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return !payload.exp || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export async function verifyAuthOnLoad() {
  const auth = getStoredAuth();
  if (!auth?.refreshToken) {
    clearAuth();
    return null;
  }
  if (isAccessTokenExpired(auth.accessToken)) {
    return refreshAccessToken();
  }
  return auth;
}

async function parseAuthResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || 'Authentication failed');
  }
  return payload.data;
}

export async function registerUser({ name, email, password, confirmPassword }) {
  const response = await fetch(`${AUTH_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, confirmPassword }),
  });
  const data = await parseAuthResponse(response);
  saveAuth(data);
  return data;
}

export async function loginUser({ email, password }) {
  const response = await fetch(`${AUTH_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseAuthResponse(response);
  saveAuth(data);
  return data;
}

export async function refreshAccessToken() {
  const auth = getStoredAuth();
  if (!auth?.refreshToken) {
    clearAuth();
    return null;
  }
  const response = await fetch(`${AUTH_URL}/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: auth.refreshToken }),
  });
  if (!response.ok) {
    clearAuth();
    return null;
  }
  const payload = await response.json().catch(() => null);
  if (!payload?.success) {
    clearAuth();
    return null;
  }
  saveAuth(payload.data);
  return payload.data;
}

export async function logoutUser() {
  const auth = getStoredAuth();
  if (auth?.refreshToken) {
    await fetch(`${AUTH_URL}/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: auth.refreshToken }),
    }).catch(() => {});
  }
  clearAuth();
}
