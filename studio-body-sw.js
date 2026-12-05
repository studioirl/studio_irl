/* Studio Body : service worker minimal. Tout passe par le réseau (clés API, génération, connexion membre) : rien n'est mis en cache. */
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){e.respondWith(fetch(e.request))});
