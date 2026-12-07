// Studio Lips 2.0 : service worker minimal (permet l'installation sur téléphone).
// Aucune mise en cache : l'appli a besoin d'internet pour Google et l'accès membres.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
 
