import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const STORAGE_KEY = 'gamebox.auth.session.v1';
const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL)
  && !SUPABASE_URL.includes('YOUR_PROJECT_REF')
  && SUPABASE_ANON_KEY.length > 20
  && !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE');

function readSession() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
}
function saveSession(session) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
}
async function request(path, { method = 'GET', body, token } = {}) {
  if (!configured) throw new Error('Сервис авторизации ещё не подключён. GameBox ожидает настройки Supabase.');
  const response = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    method,
    headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Не удалось выполнить запрос.');
  return data;
}
const withExpiry = (data) => ({ ...data, expires_at: data.expires_at || Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600) });
export const isConfigured = () => configured;
export async function signUp(email, password) {
  const data = await request('/signup', { method: 'POST', body: { email, password } });
  if (data.access_token) saveSession(withExpiry(data));
  return data;
}
export async function signIn(email, password) {
  const data = await request('/token?grant_type=password', { method: 'POST', body: { email, password } });
  saveSession(withExpiry(data));
  return data;
}
export async function getCurrentUser() {
  let session = readSession();
  if (!session?.access_token) return null;
  if (Number(session.expires_at || 0) < Date.now() / 1000 + 60 && session.refresh_token) {
    try {
      session = withExpiry(await request('/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } }));
      saveSession(session);
    } catch { saveSession(null); return null; }
  }
  try { return await request('/user', { token: session.access_token }); }
  catch { saveSession(null); return null; }
}
export async function signOut() {
  const session = readSession();
  if (session?.access_token && configured) {
    try { await request('/logout', { method: 'POST', token: session.access_token }); }
    finally { saveSession(null); }
  } else saveSession(null);
}
