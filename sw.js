const CACHE_NAME = 'gamebox-shell-v18';
const SCOPE_URL = new URL('./', self.registration.scope);
const SHELL = [
  new URL('./', SCOPE_URL).href,
  new URL('./index.html', SCOPE_URL).href,
  new URL('./manifest.json', SCOPE_URL).href,
  new URL('./assets/icon.svg', SCOPE_URL).href,
  new URL('./src/style.css', SCOPE_URL).href,
  new URL('./src/main.js', SCOPE_URL).href,
  new URL('./src/auth.js', SCOPE_URL).href,
  new URL('./src/config.js', SCOPE_URL).href,
  new URL('./src/profile.js', SCOPE_URL).href,
  new URL('./src/friends.js', SCOPE_URL).href,
  new URL('./src/admin.js', SCOPE_URL).href,
  ...['TERMS_OF_SERVICE.md','PRIVACY_POLICY.md','PERSONAL_DATA_CONSENT.md','CONTENT_POLICY.md','COPYRIGHT_POLICY.md','DISCLAIMER.md','LICENSE'].map(path => new URL('./' + path, SCOPE_URL).href)
];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(SHELL.map(async url => {
    const response = await fetch(url, { cache: 'reload' });
    if (!response.ok) throw new Error(`Failed to cache ${url}: ${response.status}`);
    await cache.put(url, response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('gamebox-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    if (request.mode === 'navigate') {
      try {
        const fresh = await fetch(request, { cache: 'no-store' });
        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(new URL('./index.html', SCOPE_URL).href, fresh.clone());
        }
        return fresh;
      } catch {
        return (await caches.match(new URL('./index.html', SCOPE_URL).href)) || Response.error();
      }
    }
    const cached = await caches.match(request);
    if (cached) {
      fetch(request).then(response => { if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response)); }).catch(() => {});
      return cached;
    }
    try {
      const response = await fetch(request);
      if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    } catch {
      if (request.mode === 'navigate') return caches.match(new URL('./index.html', SCOPE_URL).href);
      throw new Error('Offline resource unavailable');
    }
  })());
});
