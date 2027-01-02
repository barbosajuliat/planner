// Service worker: guarda o app para abrir rápido e funcionar sem internet.
const V = 'mps-v21';
const C = 'mps-covers';
const COVER_HOSTS = ['books.google.com','books.googleusercontent.com','covers.openlibrary.org','archive.org'];
const FILES = ['./','./index.html','./manifest.webmanifest','./fonts/fonts.css','./fonts/f0.woff2','./fonts/f1.woff2','./fonts/q0.woff2','./fonts/q1.woff2','./fonts/q2.woff2','./fonts/q3.woff2',
  './js/cur-data.js','./js/core.js','./js/agenda.js','./js/views.js','./js/world.js','./js/books.js','./js/flowers.js','./js/routine.js','./js/journal.js','./js/cur-more.js','./js/dash.js','./js/beauty.js','./js/fin.js','./js/album.js','./js/main.js','./js/gsync.js','./icons/icon-192.png','./img/agenda.jpg','./img/album.jpg','./img/beleza.jpg','./img/capa.jpg','./img/financas.jpg','./img/habitos.jpg','./img/leitura.jpg','./img/perfil.jpg','./img/renda2.jpg','./img/rotina.jpg','./img/vision.jpg','./img/st/t01.png','./img/st/t02.png','./img/st/t03.png','./img/st/t04.png','./img/st/t05.png','./img/st/t06.png','./img/st/t07.png','./img/st/t08.png','./img/st/t09.png','./img/st/t10.png','./img/st/t11.png','./img/st/t12.png','./img/st/t13.png','./img/st/t14.png','./img/st/t15.png','./img/st/t16.png','./img/st/t17.png','./img/st/t18.png','./img/st/t19.png','./img/st/t20.png','./img/st/t21.png','./img/st/t22.png','./img/st/t23.png','./img/st/t24.png','./img/st/t25.png','./img/st/t26.png','./img/st/t27.png','./img/st/t28.png','./img/st/t29.png','./img/st/t30.png','./img/st/t31.png','./img/st/t32.png','./img/st/t33.png','./img/st/t34.png','./img/st/t35.png','./img/st/t36.png','./img/st/t37.png','./img/st/t38.png','./vision/','./icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mps-') && k !== V && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
// rede primeiro (para pegar atualizações), cache se estiver sem internet
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // capas de livros: guarda depois da primeira vez, para aparecerem sem internet
  if (u.origin !== location.origin && COVER_HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h))) {
    e.respondWith(caches.open(C).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r }))));
    return;
  }
  if (u.origin !== location.origin) return;
  // o Cereja (./cereja/) tem service worker próprio
  if (u.pathname.startsWith(new URL('./cereja/', self.registration.scope).pathname)) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
});
