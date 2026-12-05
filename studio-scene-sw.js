// Service worker minimal : aucune mise en cache, la page est toujours la dernière version
// et la vérification d'accès membre se fait toujours en ligne.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
