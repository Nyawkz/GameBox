import { isConfigured, signUp, signIn, verifyEmail, signInWithGoogle, getCurrentUser, signOut } from './auth.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const state = { user: null, authMode: 'signup', verifying: false, view: 'home', theme: localStorage.getItem('gamebox.theme') || 'system' };
const overlay = $('#auth-overlay');
const authForm = $('#auth-form');
const authMessage = $('#auth-message');
const authSubmit = $('#auth-submit');
const authEmail = $('#auth-email');
const authPassword = $('#auth-password');
const authOtp = $('#auth-otp');

function initials(user) {
  const name = user?.name || user?.email?.split('@')[0] || '?';
  return name.trim().split(/[\s._-]+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || '?';
}
function displayName(user) {
  return user?.name || user?.email?.split('@')[0] || 'Игрок';
}
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3000);
}
function setTheme(theme) {
  state.theme = theme;
  const actual = theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme;
  document.documentElement.dataset.theme = actual;
  $('meta[name="theme-color"]').content = actual === 'dark' ? '#111114' : '#f4f4f6';
  const select = $('#theme-select');
  if (select) select.value = theme;
}
setTheme(state.theme);
$('#theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('gamebox.theme', next);
  setTheme(next);
});
$('#theme-select').addEventListener('change', event => {
  localStorage.setItem('gamebox.theme', event.target.value);
  setTheme(event.target.value);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  if (state.theme === 'system') setTheme('system');
});

function showView(view) {
  state.view = view;
  $$('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.rail-link[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#right-rail').classList.remove('mobile-open');
  $('#main-content').scrollTo({ top: 0, behavior: 'smooth' });
  if (view === 'profile' || view === 'settings') renderUser();
}
$$('.rail-link[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
$$('[data-go]').forEach(button => button.addEventListener('click', () => showView(button.dataset.go)));
$('#mobile-menu').addEventListener('click', () => $('#right-rail').classList.toggle('mobile-open'));

function openAuth(mode = 'signup') {
  state.verifying = false;
  setAuthMode(mode);
  overlay.hidden = false;
  document.body.classList.add('dialog-open');
  setTimeout(() => authEmail.focus(), 40);
}
function closeAuth() {
  overlay.hidden = true;
  document.body.classList.remove('dialog-open');
  authMessage.textContent = '';
}
$$('[data-close-auth]').forEach(button => button.addEventListener('click', closeAuth));
$('#open-auth').addEventListener('click', () => openAuth('login'));
$('#strip-action').addEventListener('click', () => state.user ? showView('profile') : openAuth('signup'));
$('#profile-auth-action').addEventListener('click', () => state.user ? handleSignOut() : openAuth('login'));
$('#settings-auth-action').addEventListener('click', () => state.user ? handleSignOut() : openAuth('login'));
$('#friends-login').addEventListener('click', () => openAuth('login'));
$('#add-friend').addEventListener('click', () => state.user ? toast('Поиск друзей появится в следующем обновлении.') : openAuth('login'));
$('#hero-profile').addEventListener('click', () => showView('profile'));
$('#profile-chip').addEventListener('click', () => showView('profile'));
$('#notifications').addEventListener('click', () => toast('Пока новых уведомлений нет.'));
$$('[data-auth-mode]').forEach(button => button.addEventListener('click', () => setAuthMode(button.dataset.authMode)));

function setAuthMode(mode) {
  state.authMode = mode;
  state.verifying = false;
  $$('.auth-tab').forEach(button => button.classList.toggle('active', button.dataset.authMode === mode));
  $('#auth-title').textContent = mode === 'signup' ? 'Создать аккаунт' : 'С возвращением';
  $('#auth-description').textContent = mode === 'signup' ? 'Один аккаунт для твоих игровых миров.' : 'Войди, чтобы продолжить.';
  $('#auth-password-wrap').hidden = false;
  $('#auth-otp-wrap').hidden = true;
  authPassword.disabled = false;
  authOtp.disabled = true;
  authEmail.readOnly = false;
  authPassword.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  authSubmit.innerHTML = mode === 'signup' ? 'Создать аккаунт <span>→</span>' : 'Войти в GameBox <span>→</span>';
  authMessage.textContent = '';
  authSubmit.disabled = false;
}
function setVerificationMode() {
  state.verifying = true;
  $$('.auth-tab').forEach(button => button.classList.remove('active'));
  $('#auth-title').textContent = 'Проверь почту';
  $('#auth-description').textContent = 'Введи одноразовый код из письма от GameBox.';
  $('#auth-password-wrap').hidden = true;
  $('#auth-otp-wrap').hidden = false;
  authPassword.disabled = true;
  authOtp.disabled = false;
  authEmail.readOnly = true;
  authSubmit.innerHTML = 'Подтвердить почту <span>→</span>';
  authOtp.focus();
}
function message(text, type = '') {
  authMessage.textContent = text;
  authMessage.className = `auth-message ${type}`;
}

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!isConfigured()) return message('Авторизация пока не настроена.', 'error');
  if (!authForm.reportValidity()) return;
  const original = authSubmit.innerHTML;
  authSubmit.disabled = true;
  authSubmit.textContent = state.verifying ? 'Проверяем код…' : 'Подключаемся…';
  try {
    if (state.verifying) {
      await verifyEmail(authEmail.value.trim(), authOtp.value.trim());
      state.user = await getCurrentUser();
      closeAuth();
      renderUser();
      toast(state.user ? 'Почта подтверждена. Добро пожаловать!' : 'Почта подтверждена. Теперь войди.');
      if (!state.user) openAuth('login');
      return;
    }
    if (state.authMode === 'signup') {
      await signUp(authEmail.value.trim(), authPassword.value, authEmail.value.split('@')[0]);
      setVerificationMode();
      message(`Код подтверждения отправлен на ${authEmail.value.trim()}.`, 'success');
      return;
    }
    const result = await signIn(authEmail.value.trim(), authPassword.value);
    state.user = result?.user || await getCurrentUser();
    if (!state.user) throw new Error('Не удалось получить сессию. Попробуй ещё раз.');
    closeAuth();
    renderUser();
    toast('Ты вошёл в GameBox.');
  } catch (error) {
    message(error?.message || 'Не удалось выполнить запрос. Попробуй ещё раз.', 'error');
  } finally {
    authSubmit.disabled = false;
    if (!overlay.hidden) authSubmit.innerHTML = state.verifying ? 'Подтвердить почту <span>→</span>' : (state.authMode === 'signup' ? 'Создать аккаунт <span>→</span>' : 'Войти в GameBox <span>→</span>');
  }
});
$('#google-signin').addEventListener('click', async () => {
  if (!isConfigured()) return message('Авторизация пока не настроена.', 'error');
  const button = $('#google-signin');
  button.disabled = true;
  button.textContent = 'Переходим к Google…';
  try {
    await signInWithGoogle();
  } catch (error) {
    message(error?.message || 'Не удалось начать вход через Google.', 'error');
    button.disabled = false;
    button.innerHTML = '<span class="google-logo">G</span> Продолжить с Google';
  }
});

async function handleSignOut() {
  try {
    await signOut();
    state.user = null;
    renderUser();
    showView('home');
    toast('Ты вышел из аккаунта.');
  } catch (error) { toast(error?.message || 'Не удалось выйти из аккаунта.'); }
}
function renderUser() {
  const user = state.user;
  const name = user ? displayName(user) : 'Гость GameBox';
  const mark = initials(user);
  ['hero-avatar','strip-avatar','profile-avatar','top-avatar'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = mark; });
  $('#strip-name').textContent = name;
  $('#strip-status').textContent = user ? (user.email || 'Аккаунт GameBox') : 'Войди, чтобы сохранять прогресс';
  $('#welcome-copy').textContent = user ? `С возвращением, ${name}. Что будем запускать сегодня?` : 'Открывай новые миры. Находи игры по настроению.';
  $('#top-name').textContent = name;
  $('#profile-name').textContent = name;
  $('#profile-email').textContent = user?.email || 'Войди, чтобы открыть профиль';
  $('#settings-account').textContent = user ? `Выполнен вход: ${user.email}` : 'Ты используешь GameBox как гость.';
  $('#open-auth').hidden = Boolean(user);
  $('#profile-chip').hidden = !user;
  $('#strip-action').textContent = user ? 'Мой профиль →' : 'Войти в аккаунт →';
  $('#profile-auth-action').textContent = user ? 'Выйти' : 'Войти';
  $('#settings-auth-action').textContent = user ? 'Выйти' : 'Войти';
  $('#friends-row').classList.toggle('signed-in', Boolean(user));
}
$('#global-search').addEventListener('input', event => {
  const query = event.target.value.trim().toLowerCase();
  if (query) showView('discover');
  $$('.game-card').forEach(card => { card.hidden = Boolean(query) && !card.textContent.toLowerCase().includes(query); });
});
$$('.filter-chip').forEach(button => button.addEventListener('click', () => {
  $$('.filter-chip').forEach(chip => chip.classList.remove('selected'));
  button.classList.add('selected');
  toast(button.textContent === 'Все' ? 'Показаны все доступные проекты.' : `Фильтр «${button.textContent}» будет применён к каталогу игр.`);
}));
$('#catalog-grid').innerHTML = $('#game-grid').innerHTML;

getCurrentUser().then(user => { state.user = user; renderUser(); }).catch(error => console.warn('GameBox session check:', error));
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
