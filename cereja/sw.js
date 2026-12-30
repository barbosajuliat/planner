// Service worker do Cereja: funciona sem internet. Mexe só nos caches "cereja-".
const V = 'cereja-v3';
const FILES = ['./','./app.css','./manifest.webmanifest','./js/foods.js','./js/core.js','./js/touch.js','./js/picker.js','./js/app.js','./fonts/f0.woff2','./fonts/f1.woff2','./icons/icon-192.png','./vendor/zxing-reader.js','./vendor/zxing_reader.wasm'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cereja-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
// rede primeiro (para pegar atualizações), cache se estiver sem internet
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(e.request, copy))) }
    return r;
  }).catch(() => caches.open(V).then(c => c.match(e.request, {ignoreSearch: true}).then(r => r || (e.request.mode === 'navigate' ? c.match('./') : Response.error())))));
});
