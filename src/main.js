import { isConfigured, signUp, signIn, verifyEmail, getCurrentUser, signOut } from './auth.js';

const $ = (selector) => document.querySelector(selector);
const form = $('#auth-form');
const notice = $('#form-notice');
const email = $('#email');
const password = $('#password');
const otp = $('#verification-code');
const passwordFields = $('#password-fields');
const verificationFields = $('#verification-fields');
const modeSwitch = $('#mode-switch');
const submit = $('#submit-button');
const submitLabel = $('#submit-label');
const formTitle = $('#form-title');
const formSubtitle = $('#form-subtitle');
const signupTab = $('#tab-signup');
const loginTab = $('#tab-login');

let mode = 'signup';

function setNotice(message = '', type = '') {
  notice.textContent = message;
  notice.className = `notice${type ? ` ${type}` : ''}`;
}

function setMode(next) {
  mode = next;
  const signup = mode === 'signup';
  const verifying = mode === 'verify';

  modeSwitch.hidden = verifying;
  passwordFields.hidden = verifying;
  verificationFields.hidden = !verifying;
  password.disabled = verifying;
  otp.disabled = !verifying;
  email.readOnly = verifying;

  signupTab.classList.toggle('is-active', signup);
  loginTab.classList.toggle('is-active', mode === 'login');
  signupTab.setAttribute('aria-selected', String(signup));
  loginTab.setAttribute('aria-selected', String(mode === 'login'));

  if (verifying) {
    formTitle.textContent = 'Подтверди почту';
    formSubtitle.textContent = 'Введи одноразовый код из письма от Neon Auth.';
    submitLabel.textContent = 'Подтвердить почту';
  } else {
    formTitle.textContent = signup ? 'Создать аккаунт' : 'С возвращением';
    formSubtitle.textContent = signup ? 'Пара минут — и ты в GameBox.' : 'Войди, чтобы продолжить.';
    submitLabel.textContent = signup ? 'Создать аккаунт' : 'Войти в GameBox';
    password.autocomplete = signup ? 'new-password' : 'current-password';
  }

  setNotice();
}

signupTab.addEventListener('click', () => setMode('signup'));
loginTab.addEventListener('click', () => setMode('login'));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setNotice();

  if (!isConfigured()) {
    setNotice('Сервис авторизации не настроен. Проверь подключение Neon в конфигурации GameBox.', 'warning');
    return;
  }
  if (!form.reportValidity()) return;

  submit.disabled = true;
  submitLabel.textContent = mode === 'verify'
    ? 'Проверяем код…'
    : mode === 'signup' ? 'Создаём аккаунт…' : 'Входим…';

  try {
    if (mode === 'verify') {
      await verifyEmail(email.value.trim(), otp.value.trim());
      const user = await getCurrentUser();
      if (user) {
        renderSignedIn(user);
      } else {
        setMode('login');
        setNotice('Почта подтверждена. Теперь войди в аккаунт.', 'success');
      }
      return;
    }

    if (mode === 'signup') {
      await signUp(email.value.trim(), password.value);
      setMode('verify');
      setNotice(`Мы отправили код подтверждения на ${email.value.trim()}.`, 'success');
      otp.focus();
      return;
    }

    const result = await signIn(email.value.trim(), password.value);
    const user = result?.user || await getCurrentUser();
    if (!user) throw new Error('Вход не завершён. Попробуй ещё раз.');
    renderSignedIn(user);
  } catch (error) {
    setNotice(error?.message || 'Не удалось выполнить запрос. Попробуй ещё раз.', 'error');
  } finally {
    submit.disabled = false;
    if (submit.isConnected) {
      submitLabel.textContent = mode === 'verify'
        ? 'Подтвердить почту'
        : mode === 'signup' ? 'Создать аккаунт' : 'Войти в GameBox';
    }
  }
});

function renderSignedIn(user) {
  if (!user) return;
  const card = $('.auth-card');
  card.innerHTML = '<div class="signed-in-mark">✓</div><p class="eyebrow">GAMEBOX ACCOUNT</p><h2>Ты в системе.</h2><p class="signed-in-copy">Вход выполнен для <strong></strong>.</p><p class="notice success">Аккаунт GameBox активен. Игровые разделы появятся здесь позже.</p><button class="secondary-button" id="sign-out" type="button">Выйти из аккаунта</button>';
  card.querySelector('strong').textContent = user.email || 'твоего аккаунта';
  $('#sign-out').addEventListener('click', async () => {
    const button = $('#sign-out');
    button.disabled = true;
    try {
      await signOut();
      window.location.reload();
    } catch (error) {
      button.disabled = false;
      button.textContent = error?.message || 'Не удалось выйти';
    }
  });
}

const themeButton = $('#theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeMeta?.setAttribute('content', theme === 'dark' ? '#111214' : '#f4f4f2');
  themeButton.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
}

const storedTheme = localStorage.getItem('gamebox.theme');
setTheme(storedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeButton.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('gamebox.theme', next);
  setTheme(next);
});

getCurrentUser().then((user) => {
  if (user) renderSignedIn(user);
}).catch((error) => {
  console.warn('GameBox session check failed:', error);
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
