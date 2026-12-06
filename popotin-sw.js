/* Studio Popotin : service worker.
   - Ne touche JAMAIS aux appels vers d'autres sites (connexion membres Supabase, Vertex, kie.ai, polices) :
     seules les requetes du studio lui-meme sont gerees ici, la protection membres reste donc toujours active.
   - Reseau d'abord, copie locale seulement si le telephone est hors ligne.
   - Change VERSION a chaque mise a jour du studio pour vider l'ancienne copie. */
var VERSION = 'popotin-v1';
var FILES = [
  './studio-popotin-2.0.html',
  './popotin-manifest.json',
  './popotin-icon-180.png',
  './popotin-icon-192.png',
  './popotin-icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('popotin-') === 0 && k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('./studio-popotin-2.0.html'); });
    })
  );
});
