// Studio Scene : le reseau est toujours prioritaire (l'appli a besoin d'internet : connexion + IA).
// Le cache ne sert que de secours pour ouvrir la page et les icones si le reseau lache.
var CACHE = 'studio-scene-v1';

self.addEventListener('install', function(e) { self.skipWaiting(); });

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!/studio-scene-irl2\.0(\.html|\.webmanifest|_icon_\d+\.png)$/.test(url.pathname)) return;
  e.respondWith(
    fetch(req).then(function(res) {
      var copy = res.clone();
      caches.open(CACHE).then(function(c) { c.put(req, copy); });
      return res;
    }).catch(function() { return caches.match(req); })
  );
});
