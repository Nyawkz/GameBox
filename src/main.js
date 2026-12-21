import { isConfigured, signUp, signIn, verifyEmail, resendVerificationEmail, signInWithGoogle, getCurrentUser, signOut } from './auth.js';
import { fetchProfile, persistProfile } from './profile.js';
import { searchPlayers, getFriendRequests, getFriends, getProfiles, sendFriendRequest, answerFriendRequest, removeFriend } from './friends.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const state = { user: null, profile: null, pendingFriendCount: 0, authMode: 'login', verifying: false, view: 'home', theme: localStorage.getItem('gamebox.theme') || 'system' };
const overlay = $('#auth-overlay');
const authForm = $('#auth-form');
const authMessage = $('#auth-message');
const authSubmit = $('#auth-submit');
const authEmail = $('#auth-email');
const authPassword = $('#auth-password');
const authOtp = $('#auth-otp');

function initials(user) {
  const name = profilePrefs().nickname || user?.name || user?.email?.split('@')[0] || '?';
  return name.trim().split(/[\s._-]+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || '?';
}
function profileStorageKey(user = state.user) {
  return `gamebox.profile.${user?.id || user?.email || 'guest'}`;
}
function readLocalProfile(user = state.user) {
  try { return JSON.parse(localStorage.getItem(profileStorageKey(user)) || '{}'); }
  catch { return {}; }
}
function profilePrefs() {
  return state.user ? (state.profile || readLocalProfile()) : readLocalProfile(null);
}
async function hydrateProfile() {
  if (!state.user) { state.profile = null; return; }
  const cached = readLocalProfile();
  const defaultNickname = `Игрок-${String(state.user.id).slice(-4)}`;
  state.profile = {nickname:cached.nickname || defaultNickname,avatar:cached.avatar || ''};
  renderUser();
  try {
    const remote = await fetchProfile();
    if (remote) {
      state.profile = { nickname: remote.nickname, avatar: remote.avatar_data || '' };
    } else {
      const saved = await persistProfile(state.user.id, state.profile);
      state.profile = { nickname: saved.nickname, avatar: saved.avatar_data || '' };
    }
    localStorage.setItem(profileStorageKey(), JSON.stringify(state.profile || {}));
  } catch (error) {
    console.warn('GameBox profile sync:', error);
  }
  renderUser();
}
function displayName(user) {
  const saved = profilePrefs();
  return saved.nickname || user?.name || user?.email?.split('@')[0] || 'Игрок';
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
  if (view === 'library') renderLibrary();
  if (view === 'discover') renderCatalog();
  if (view === 'friends') loadFriendsPage();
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
  if (!state.user) return;
  overlay.hidden = true;
  document.body.classList.remove('dialog-open');
  authMessage.textContent = '';
}
$$('[data-close-auth]').forEach(button => button.addEventListener('click', closeAuth));
document.addEventListener('keydown', event => { if (event.key === 'Escape') { if (!profileOverlay?.hidden) closeProfileEditor(); else if (!overlay.hidden) closeAuth(); } });
$('#open-auth').addEventListener('click', () => openAuth('login'));
$('#strip-action').addEventListener('click', () => state.user ? showView('profile') : openAuth('signup'));
$('#profile-auth-action').addEventListener('click', () => state.user ? handleSignOut() : openAuth('login'));
$('#settings-auth-action').addEventListener('click', () => state.user ? handleSignOut() : openAuth('login'));
$('#friends-login').addEventListener('click', () => openAuth('login'));
$('#add-friend').addEventListener('click', () => state.user ? showView('friends') : openAuth('login'));
$('#profile-chip').addEventListener('click', () => showView('profile'));
$('#notifications').addEventListener('click', () => state.pendingFriendCount ? showView('friends') : toast('Пока новых уведомлений нет.'));
function renderNotificationCount() {
  const count = $('#notification-count');
  const dot = $('#notification-dot');
  count.textContent = state.pendingFriendCount > 9 ? '9+' : String(state.pendingFriendCount);
  count.hidden = state.pendingFriendCount === 0;
  dot.hidden = state.pendingFriendCount > 0;
}
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  $('#install-app').textContent = 'Установить приложение';
});
$('#install-app').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    return;
  }
  const isAppleMobile = /iphone|ipad|ipod/i.test(navigator.userAgent);
  toast(isAppleMobile ? 'Нажми «Поделиться» в Safari, затем «На экран Домой».' : 'Открой меню браузера и выбери «Установить приложение» или «Добавить на главный экран».');
});
$$('[data-auth-mode]').forEach(button => button.addEventListener('click', () => setAuthMode(button.dataset.authMode)));

function setAuthMode(mode) {
  state.authMode = mode;
  state.verifying = false;
  $$('.auth-tab').forEach(button => button.classList.toggle('active', button.dataset.authMode === mode));
  $('#auth-title').textContent = mode === 'signup' ? 'Создать аккаунт' : 'С возвращением';
  $('#auth-description').textContent = mode === 'signup' ? 'Один аккаунт для твоих игровых миров.' : 'Войди, чтобы продолжить.';
  $('#auth-password-wrap').hidden = false;
  $('#auth-otp-wrap').hidden = true;
  $('#signup-consents').hidden = mode !== 'signup';
  authPassword.disabled = false;
  authOtp.disabled = true;
  authOtp.required = false;
  authOtp.value = '';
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
  authOtp.required = true;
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
  if (state.authMode === 'signup' && (!$('#accept-terms').checked || !$('#accept-privacy').checked)) {
    return message('Для регистрации нужно отдельно принять условия и дать согласие на обработку персональных данных.', 'error');
  }
  if (!isConfigured()) return message('Авторизация пока не настроена.', 'error');
  if (!authForm.reportValidity()) return;
  const original = authSubmit.innerHTML;
  authSubmit.disabled = true;
  authSubmit.textContent = state.verifying ? 'Проверяем код…' : 'Подключаемся…';
  try {
    if (state.verifying) {
      await verifyEmail(authEmail.value.trim(), authOtp.value.trim());
      state.user = await getCurrentUser();
      await hydrateProfile();
      if (state.user) $('#app').hidden = false;
      closeAuth();
      renderUser();
      toast(state.user ? 'Почта подтверждена. Добро пожаловать!' : 'Почта подтверждена. Теперь войди.');
      if (!state.user) openAuth('login');
      return;
    }
    if (state.authMode === 'signup') {
      await signUp(authEmail.value.trim(), authPassword.value, 'Игрок');
      setVerificationMode();
      message(`Код подтверждения отправлен на ${authEmail.value.trim()}.`, 'success');
      return;
    }
    const result = await signIn(authEmail.value.trim(), authPassword.value);
    state.user = result?.user || await getCurrentUser();
    if (!state.user) throw new Error('Не удалось получить сессию. Попробуй ещё раз.');
    await hydrateProfile();
    $('#app').hidden = false;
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
  if (!$('#accept-terms').checked || !$('#accept-privacy').checked) {
    return message('Перед продолжением через Google отметь оба пункта согласия во вкладке «Регистрация».', 'error');
  }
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
    state.profile = null;
    state.pendingFriendCount = 0;
    $('#app').hidden = true;
    renderUser();
    openAuth('login');
  } catch (error) { toast(error?.message || 'Не удалось выйти из аккаунта.'); }
}
function renderUser() {
  const user = state.user;
  const prefs = profilePrefs();
  const name = user ? displayName(user) : 'Гость GameBox';
  const mark = initials(user);
  ['strip-avatar','profile-avatar','top-avatar'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = mark;
    el.style.backgroundImage = prefs.avatar ? `url("${prefs.avatar}")` : '';
    el.classList.toggle('has-image', Boolean(prefs.avatar));
  });
  $('#strip-name').textContent = name;
  $('#strip-status').textContent = user ? (user.email || 'Аккаунт GameBox') : 'Войди, чтобы сохранять прогресс';
    $('#top-name').textContent = name;
  $('#profile-name').textContent = name;
  $('#profile-email').textContent = user?.email || 'Войди, чтобы открыть профиль';
  $('#settings-account').textContent = user ? `Выполнен вход: ${user.email}` : 'Ты используешь GameBox как гость.';
  $('#open-auth').hidden = Boolean(user);
  $('#profile-chip').hidden = !user;
  $('#edit-profile').textContent = user ? 'Настроить профиль' : 'Настроить гостевой профиль';
  $('#strip-action').textContent = user ? 'Мой профиль →' : 'Войти в аккаунт →';
  $('#profile-auth-action').textContent = user ? 'Выйти' : 'Войти';
  $('#settings-auth-action').textContent = user ? 'Выйти' : 'Войти';
  $('#friends-row').classList.toggle('signed-in', Boolean(user));
  loadHomeFriends();
}


let homeFriendsCache = [];
let homeFriendsLoadedFor = null;
let friendPageBusy = false;

function playerInitials(player) {
  return (player?.nickname || 'Игрок').trim().split(/[\\s._-]+/).slice(0,2).map(part => part[0]?.toUpperCase() || '').join('') || '?';
}
function createPlayerAvatar(player, size = '') {
  const avatar = document.createElement('span');
  avatar.className = `avatar ${size}`.trim();
  avatar.textContent = playerInitials(player);
  if (player?.avatar_data) {
    avatar.style.backgroundImage = `url("${player.avatar_data}")`;
    avatar.classList.add('has-image');
  }
  return avatar;
}
function createPlayerRow(player, actions = []) {
  const row = document.createElement('div');
  row.className = 'friend-user-row';
  row.append(createPlayerAvatar(player, 'friend-row-avatar'));
  const info = document.createElement('div');
  info.className = 'friend-user-info';
  const name = document.createElement('strong');
  name.textContent = player.nickname || 'Игрок GameBox';
  const sub = document.createElement('small');
  sub.textContent = 'Игрок GameBox';
  info.append(name, sub);
  row.append(info);
  const actionBox = document.createElement('div');
  actionBox.className = 'friend-row-actions';
  actions.forEach(action => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = action.primary ? 'primary-small' : 'subtle-button friend-action';
    button.textContent = action.label;
    button.disabled = Boolean(action.disabled);
    if (action.onClick) button.addEventListener('click', action.onClick);
    actionBox.append(button);
  });
  if (actions.length) row.append(actionBox);
  return row;
}
function renderHomeFriends() {
  const list = $('#home-friends-list');
  const empty = $('#home-friends-empty');
  if (!list || !empty) return;
  list.replaceChildren();
  homeFriendsCache.forEach(player => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'home-friend';
    button.title = player.nickname || 'Игрок';
    button.append(createPlayerAvatar(player));
    const label = document.createElement('small');
    label.textContent = player.nickname || 'Игрок';
    button.append(label);
    button.addEventListener('click', () => showView('friends'));
    list.append(button);
  });
  empty.hidden = homeFriendsCache.length > 0;
  empty.textContent = state.user ? 'Пока нет друзей. Найди игроков и отправь им заявку.' : 'Войди, чтобы находить игроков и добавлять их в друзья.';
}
async function loadHomeFriends(force = false) {
  if (!state.user) {
    homeFriendsCache = [];
    homeFriendsLoadedFor = null;
    state.pendingFriendCount = 0;
    renderNotificationCount();
    renderHomeFriends();
    return;
  }
  const userId = state.user.id;
  if (!force && homeFriendsLoadedFor === userId) { renderHomeFriends(); return; }
  try {
    const [friends,requests] = await Promise.all([getFriends(userId),getFriendRequests(userId)]);
    if (state.user?.id !== userId) return;
    homeFriendsCache = friends;
    homeFriendsLoadedFor = userId;
    state.pendingFriendCount = requests.incoming.length;
    renderNotificationCount();
    renderHomeFriends();
  } catch (error) {
    console.warn('GameBox friends preview:', error);
  }
}
function setFriendEmpty(id, visible) {
  const el = document.getElementById(id);
  if (el) el.hidden = !visible;
}
async function loadFriendsPage() {
  const guest = $('#friends-guest');
  const app = $('#friends-app');
  if (!state.user) {
    guest.hidden = false;
    app.hidden = true;
    return;
  }
  guest.hidden = true;
  app.hidden = false;
  if (friendPageBusy) return;
  friendPageBusy = true;
  const userId = state.user.id;
  try {
    const [friends, requests] = await Promise.all([getFriends(userId), getFriendRequests(userId)]);
    if (state.user?.id !== userId) return;
    state.pendingFriendCount = requests.incoming.length;
    renderNotificationCount();
    const incomingProfiles = await getProfiles(requests.incoming.map(item => item.requester_id));
    const outgoingProfiles = await getProfiles(requests.outgoing.map(item => item.addressee_id));
    const incomingMap = new Map(incomingProfiles.map(item => [item.user_id,item]));
    const outgoingMap = new Map(outgoingProfiles.map(item => [item.user_id,item]));
    const incomingList = $('#incoming-requests');
    incomingList.replaceChildren();
    requests.incoming.forEach(request => {
      const player = incomingMap.get(request.requester_id) || {nickname:'Игрок GameBox'};
      incomingList.append(createPlayerRow(player,[
        {label:'Принять',primary:true,onClick:()=>handleFriendRequest(request.id,'accepted')},
        {label:'Отклонить',onClick:()=>handleFriendRequest(request.id,'declined')}
      ]));
    });
    setFriendEmpty('incoming-empty', requests.incoming.length === 0);
    const outgoingList = $('#outgoing-requests');
    outgoingList.replaceChildren();
    requests.outgoing.forEach(request => {
      const player = outgoingMap.get(request.addressee_id) || {nickname:'Игрок GameBox'};
      outgoingList.append(createPlayerRow(player,[{label:'Отменить',onClick:()=>handleRemoveFriend(request.id)}]));
    });
    setFriendEmpty('outgoing-empty', requests.outgoing.length === 0);
    const friendList = $('#friend-list-items');
    friendList.replaceChildren();
    friends.forEach(player => {
      friendList.append(createPlayerRow(player,[{label:'Убрать',onClick:()=>handleRemoveFriend(player.relationId)}]));
    });
    setFriendEmpty('friends-empty', friends.length === 0);
    homeFriendsCache = friends;
    homeFriendsLoadedFor = userId;
    renderHomeFriends();
    const searchStatus = $('#friend-search-status');
    if (!$('#friend-search').value.trim()) searchStatus.textContent = 'Ищи игроков по никнейму.';
  } catch (error) {
    $('#friend-search-status').textContent = error?.message || 'Не удалось загрузить список друзей.';
  } finally {
    friendPageBusy = false;
  }
}
async function runFriendSearch() {
  if (!state.user) return openAuth('login');
  const query = $('#friend-search').value.trim();
  const status = $('#friend-search-status');
  const results = $('#friend-search-results');
  if (query.length < 2) {
    status.textContent = 'Введи минимум два символа никнейма.';
    results.replaceChildren();
    return;
  }
  status.textContent = 'Ищем игроков…';
  results.replaceChildren();
  try {
    const [players,friends,requests] = await Promise.all([
      searchPlayers(query,state.user.id),getFriends(state.user.id),getFriendRequests(state.user.id)
    ]);
    const friendIds = new Set(friends.map(player=>player.user_id));
    const incomingIds = new Set(requests.incoming.map(item=>item.requester_id));
    const outgoingIds = new Set(requests.outgoing.map(item=>item.addressee_id));
    results.replaceChildren();
    players.forEach(player => {
      let action;
      if (friendIds.has(player.user_id)) action={label:'Уже друзья',disabled:true};
      else if (incomingIds.has(player.user_id)) {
        const request=requests.incoming.find(item=>item.requester_id===player.user_id);
        action={label:'Принять заявку',primary:true,onClick:()=>handleFriendRequest(request.id,'accepted')};
      } else if (outgoingIds.has(player.user_id)) action={label:'Отправлено',disabled:true};
      else action={label:'Добавить',primary:true,onClick:()=>handleSendFriendRequest(player.user_id)};
      results.append(createPlayerRow(player,[action]));
    });
    status.textContent = players.length ? `Найдено игроков: ${players.length}` : 'Игроки с таким никнеймом не найдены.';
  } catch (error) {
    status.textContent = error?.message || 'Не удалось выполнить поиск.';
  }
}
async function handleSendFriendRequest(targetId) {
  try {
    await sendFriendRequest(state.user.id,targetId);
    toast('Заявка в друзья отправлена.');
    await loadFriendsPage();
    await runFriendSearch();
  } catch (error) {
    toast(error?.message || 'Не удалось отправить заявку.');
  }
}
async function handleFriendRequest(requestId,status) {
  try {
    await answerFriendRequest(state.user.id,requestId,status);
    toast(status==='accepted' ? 'Теперь вы друзья.' : 'Заявка отклонена.');
    await loadFriendsPage();
    await loadHomeFriends(true);
    if ($('#friend-search').value.trim()) await runFriendSearch();
  } catch (error) {
    toast(error?.message || 'Не удалось обработать заявку.');
  }
}
async function handleRemoveFriend(relationId) {
  try {
    await removeFriend(state.user.id,relationId);
    toast('Игрок удалён из друзей.');
    await loadFriendsPage();
    await loadHomeFriends(true);
  } catch (error) {
    toast(error?.message || 'Не удалось удалить игрока.');
  }
}
$('#friend-search-button').addEventListener('click', runFriendSearch);
$('#friend-search').addEventListener('keydown', event => { if (event.key === 'Enter') runFriendSearch(); });

const profileOverlay = $('#profile-overlay');
let pendingAvatar = '';
function openProfileEditor() {
  const prefs = profilePrefs();
  $('#profile-nickname').value = prefs.nickname || (state.user ? `Игрок-${String(state.user.id).slice(-4)}` : '');
  pendingAvatar = prefs.avatar || '';
  const preview = $('#avatar-preview');
  preview.textContent = initials(state.user);
  preview.style.backgroundImage = pendingAvatar ? `url("${pendingAvatar}")` : '';
  preview.classList.toggle('has-image', Boolean(pendingAvatar));
  $('#profile-edit-message').textContent = 'PNG, JPG или WebP · до 2 МБ';
  profileOverlay.hidden = false;
  document.body.classList.add('dialog-open');
}
function closeProfileEditor() {
  profileOverlay.hidden = true;
  document.body.classList.remove('dialog-open');
}
$('#edit-profile').addEventListener('click', openProfileEditor);
$$('[data-close-profile]').forEach(button => button.addEventListener('click', closeProfileEditor));
$('#profile-avatar-file').addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    $('#profile-edit-message').textContent = 'Выбери PNG, JPG или WebP размером до 2 МБ.';
    event.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      pendingAvatar = canvas.toDataURL('image/webp', 0.82);
      $('#avatar-preview').style.backgroundImage = `url("${pendingAvatar}")`;
      $('#avatar-preview').textContent = '';
      $('#avatar-preview').classList.add('has-image');
      $('#profile-edit-message').textContent = 'Изображение подготовлено и уменьшено для быстрой загрузки.';
    };
    image.onerror = () => { $('#profile-edit-message').textContent = 'Не удалось прочитать изображение.'; };
    image.src = String(reader.result);
  };
  reader.readAsDataURL(file);
});
$('#save-profile').addEventListener('click', async () => {
  const nickname = $('#profile-nickname').value.trim();
  if (nickname.length < 2) {
    $('#profile-edit-message').textContent = 'Никнейм должен содержать минимум 2 символа.';
    return;
  }
  const button = $('#save-profile');
  button.disabled = true;
  button.textContent = 'Сохраняем…';
  const nextProfile = {nickname, avatar:pendingAvatar};
  try {
    if (state.user) {
      const saved = await persistProfile(state.user.id, nextProfile);
      state.profile = {nickname:saved.nickname, avatar:saved.avatar_data || ''};
      localStorage.setItem(profileStorageKey(), JSON.stringify(state.profile));
    } else {
      state.profile = null;
      localStorage.setItem(profileStorageKey(null), JSON.stringify(nextProfile));
    }
    renderUser();
    closeProfileEditor();
    toast(state.user ? 'Профиль сохранён в аккаунте.' : 'Профиль сохранён на этом устройстве.');
  } catch (error) {
    $('#profile-edit-message').textContent = error?.message || 'Не удалось сохранить профиль. Проверь подключение и попробуй снова.';
  } finally {
    button.disabled = false;
    button.textContent = 'Сохранить';
  }
});
$('#reset-profile').addEventListener('click', async () => {
  pendingAvatar = '';
  if (state.user) {
    try {
      const nickname = `Игрок-${String(state.user.id).slice(-4)}`;
      const saved = await persistProfile(state.user.id, {nickname, avatar:''});
      state.profile = {nickname:saved.nickname, avatar:''};
      localStorage.setItem(profileStorageKey(), JSON.stringify(state.profile));
    } catch (error) {
      $('#profile-edit-message').textContent = error?.message || 'Не удалось сбросить профиль.';
      return;
    }
  } else {
    localStorage.removeItem(profileStorageKey(null));
    state.profile = null;
  }
  renderUser();
  closeProfileEditor();
  toast('Настройки профиля сброшены.');
});


$('#clear-search')?.addEventListener('click', () => { $('#global-search').value = ''; activeCategory = 'Все'; $$('.filter-chip').forEach((chip,index) => chip.classList.toggle('selected', index === 0)); renderCatalog(); });

const gameCatalog = [
  {id:'chess-chaos',name:'Chess Chaos',category:'Настольные',tag:'CHESS · ONLINE',symbol:'♞',art:'one',description:'Шахматы с AI, Stockfish, редактором досок и онлайн-матчами.',url:'https://nyawkz.github.io/chess-chaos/'},
  {id:'chemistry-lab',name:'Chemistry Lab',category:'Песочницы',tag:'3D LAB',symbol:'⚗',art:'two',description:'Интерактивная 3D лаборатория с материалами, нагревом и электричеством.',url:'https://nyawkz.github.io/chemistry/'},
  {id:'npc-dummy-lab',name:'NPC — Dummy Lab',category:'Эксперименты',tag:'SIMULATION',symbol:'◈',art:'three',description:'Экспериментальная песочница с персонажем, памятью и потребностями.',url:'https://nyawkz.github.io/npc/'},
  {id:'tech-business',name:'Tech Business',category:'Симуляторы',tag:'TYCOON',symbol:'▦',art:'five',description:'Создай технологическую компанию, разрабатывай устройства и исследуй технологии.',url:'https://nyawkz.github.io/tech-buisness/'},
  {id:'shelter-sonara',name:'Shelter Sonara',category:'Генераторы',tag:'BOARD GAME TOOL',symbol:'⌂',art:'six',description:'Генератор персонажей и катастроф для настольной игры «Бункер».',url:'https://nyawkz.github.io/bunker/'},
  {id:'mindshift',name:'Mindshift',category:'Головоломки',tag:'COMING SOON',symbol:'⬡',art:'four',description:'Логические задачи и испытания. Проект готовится к публикации.'}
];
let storedFavorites = []; try { storedFavorites = JSON.parse(localStorage.getItem('gamebox.library') || '[]'); } catch { storedFavorites = []; }
const favorites = new Set(Array.isArray(storedFavorites) ? storedFavorites : []);
let activeCategory = 'Все';
function createGameCard(game) {
  const card = document.createElement('article');
  card.className = 'game-card';
  card.dataset.gameId = game.id;
  card.dataset.category = game.category;
  const art = document.createElement('div');
  art.className = `game-art game-art-${game.art}`;
  art.innerHTML = `<span class="game-symbol">${game.symbol}</span><span class="game-label">${game.tag}</span>`;
  const meta = document.createElement('div');
  meta.className = 'game-meta';
  const info = document.createElement('div');
  const title = document.createElement('strong'); title.textContent = game.name;
  const subtitle = document.createElement('small'); subtitle.textContent = `${game.category} · Концепт`;
  info.append(title, subtitle);
  const favorite = document.createElement('button');
  favorite.className = `favorite-button${favorites.has(game.id) ? ' saved' : ''}`;
  favorite.type = 'button'; favorite.setAttribute('aria-label', favorites.has(game.id) ? 'Убрать из библиотеки' : 'Добавить в библиотеку');
  favorite.textContent = favorites.has(game.id) ? '♥' : '♡';
  favorite.addEventListener('click', () => toggleFavorite(game.id));
  meta.append(info, favorite);
  const footer = document.createElement('div');
  footer.className = 'game-footer';
  if (game.url) {
    const launch = document.createElement('a');
    launch.className = 'game-launch';
    launch.href = game.url;
    launch.target = '_blank';
    launch.rel = 'noopener noreferrer';
    launch.textContent = 'Играть';
    footer.append(launch);
  } else {
    const soon = document.createElement('span');
    soon.className = 'game-coming';
    soon.textContent = 'Скоро';
    footer.append(soon);
  }
  card.append(art, meta, footer);
  return card;
}
function renderCatalog() {
  const query = $('#global-search').value.trim().toLocaleLowerCase('ru');
  const catalog = $('#catalog-grid');
  catalog.replaceChildren();
  const matches = gameCatalog.filter(game =>
    (activeCategory === 'Все' || game.category === activeCategory) &&
    `${game.name} ${game.category} ${game.description}`.toLocaleLowerCase('ru').includes(query)
  );
  matches.forEach(game => catalog.append(createGameCard(game)));
  $('#catalog-empty').hidden = matches.length > 0;
  $('#catalog-count').textContent = `${matches.length} ${matches.length === 1 ? 'проект' : matches.length > 1 && matches.length < 5 ? 'проекта' : 'проектов'}`;
}
function renderHomeGames() {
  const grid = $('#game-grid');
  grid.replaceChildren(...gameCatalog.map(createGameCard));
}
function renderLibrary() {
  const items = gameCatalog.filter(game => favorites.has(game.id));
  const grid = $('#library-grid');
  grid.replaceChildren(...items.map(createGameCard));
  $('#library-empty').hidden = items.length > 0;
}
function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
  localStorage.setItem('gamebox.library', JSON.stringify([...favorites]));
  renderHomeGames(); renderCatalog(); renderLibrary();
  toast(favorites.has(id) ? 'Добавлено в библиотеку.' : 'Удалено из библиотеки.');
}
$$('.filter-chip').forEach(button => button.addEventListener('click', () => {
  activeCategory = button.dataset.category || button.textContent.trim();
  $$('.filter-chip').forEach(chip => chip.classList.toggle('selected', chip === button));
  renderCatalog();
}));
$('#global-search').addEventListener('input', () => {
  showView('discover');
  renderCatalog();
});
renderHomeGames(); renderCatalog(); renderLibrary();

getCurrentUser().then(async user => {
  state.user = user;
  if (user) {
    await hydrateProfile();
    $('#app').hidden = false;
    overlay.hidden = true;
    document.body.classList.remove('dialog-open');
    renderUser();
  } else {
    setAuthMode('login');
    overlay.hidden = false;
    document.body.classList.add('dialog-open');
    authEmail.focus();
  }
}).catch(error => {
  console.warn('GameBox session check:', error);
  setAuthMode('login');
  overlay.hidden = false;
  document.body.classList.add('dialog-open');
});
if ('serviceWorker' in navigator) {
  let hadController = Boolean(navigator.serviceWorker.controller);
  let reloadingForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloadingForUpdate) {
      reloadingForUpdate = true;
      window.location.reload();
    }
    hadController = true;
  });
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      await registration.update();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    } catch (error) {
      console.warn('GameBox update check:', error);
    }
  });
}
