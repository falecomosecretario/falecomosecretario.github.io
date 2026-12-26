// Guarda só as telas para abrir rápido. Demandas e fotos nunca ficam aqui.
const V = 'fs-10', A = ['./', 'index.html', 'app.css', 'config.js', 'comum.js', 'morador.js', 'simbolo.svg', 'icone-192.png', 'allan.jpg'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(A))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
