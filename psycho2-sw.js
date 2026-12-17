/* Studio Psycho : service worker minimal.
   Garde la coquille de l'appli en cache pour qu'elle s'ouvre comme une appli.
   Les appels à Google / kie.ai ne sont jamais interceptés (autre domaine). */
var CACHE = 'studio-psycho2-v1';
var ASSETS = ['studio-psycho-2.0.html', 'psycho2-manifest.webmanifest', 'psycho2-icon-192.png', 'psycho2-icon-512.png', 'psycho2-icon-maskable-512.png', 'psycho2-apple-touch-icon.png'];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(ASSETS.map(function(a){ return c.add(a).catch(function(){}); }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

// Réseau d'abord (les mises à jour arrivent tout de suite), cache en secours hors ligne
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function(res){
      if(res && res.ok){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req).then(function(r){ return r || caches.match('studio-psycho-2.0.html'); });
    })
  );
});
