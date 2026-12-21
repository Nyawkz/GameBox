import { isConfigured, signUp, signIn, getCurrentUser, signOut } from './auth.js';
const $ = (s) => document.querySelector(s);
const form = $('#auth-form'), notice = $('#form-notice'), email = $('#email'), password = $('#password');
const submit = $('#submit-button'), submitLabel = $('#submit-label'), formTitle = $('#form-title'), formSubtitle = $('#form-subtitle');
const signupTab = $('#tab-signup'), loginTab = $('#tab-login');
let mode = 'signup';
function setNotice(message = '', type = '') { notice.textContent = message; notice.className = `notice${type ? ` ${type}` : ''}`; }
function setMode(next) {
  mode = next; const signup = mode === 'signup';
  signupTab.classList.toggle('is-active', signup); loginTab.classList.toggle('is-active', !signup);
  signupTab.setAttribute('aria-selected', String(signup)); loginTab.setAttribute('aria-selected', String(!signup));
  formTitle.textContent = signup ? 'Создать аккаунт' : 'С возвращением';
  formSubtitle.textContent = signup ? 'Пара минут — и ты в GameBox.' : 'Войди, чтобы продолжить.';
  submitLabel.textContent = signup ? 'Создать аккаунт' : 'Войти в GameBox';
  password.autocomplete = signup ? 'new-password' : 'current-password'; setNotice();
}
signupTab.addEventListener('click', () => setMode('signup'));
loginTab.addEventListener('click', () => setMode('login'));
form.addEventListener('submit', async (event) => {
  event.preventDefault(); setNotice();
  if (!isConfigured()) { setNotice('Авторизация пока не подключена: создай проект GameBox в Supabase и добавь его URL и публичный ключ в src/config.js.', 'warning'); return; }
  if (!form.reportValidity()) return;
  submit.disabled = true; submitLabel.textContent = mode === 'signup' ? 'Создаём аккаунт…' : 'Входим…';
  try {
    const result = mode === 'signup' ? await signUp(email.value.trim(), password.value) : await signIn(email.value.trim(), password.value);
    if (mode === 'signup' && !result.access_token) {
      setMode('login'); setNotice('Проверь почту и подтверди адрес, затем войди в аккаунт.', 'success');
    } else { setNotice(mode === 'signup' ? 'Аккаунт создан. Добро пожаловать в GameBox!' : 'Вход выполнен.', 'success'); renderSignedIn(result.user); }
  } catch (error) { setNotice(error.message || 'Что-то пошло не так. Попробуй ещё раз.', 'error'); }
  finally { submit.disabled = false; submitLabel.textContent = mode === 'signup' ? 'Создать аккаунт' : 'Войти в GameBox'; }
});
function renderSignedIn(user) {
  if (!user) return;
  const card = $('.auth-card');
  card.innerHTML = '<div class="signed-in-mark">✓</div><p class="eyebrow">GAMEBOX ACCOUNT</p><h2>Ты в системе.</h2><p class="signed-in-copy">Вход выполнен для <strong></strong>.</p><p class="notice success">Аккаунт GameBox активен. Игровые разделы появятся здесь позже.</p><button class="secondary-button" id="sign-out" type="button">Выйти из аккаунта</button>';
  card.querySelector('strong').textContent = user.email || 'твоего аккаунта';
  $('#sign-out').addEventListener('click', async () => { await signOut(); window.location.reload(); });
}
const themeButton = $('#theme-toggle'), themeMeta = document.querySelector('meta[name="theme-color"]');
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeMeta?.setAttribute('content', theme === 'dark' ? '#111214' : '#f4f4f2');
  themeButton.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
}
const storedTheme = localStorage.getItem('gamebox.theme');
setTheme(storedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeButton.addEventListener('click', () => { const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('gamebox.theme', next); setTheme(next); });
getCurrentUser().then((user) => { if (user) renderSignedIn(user); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
