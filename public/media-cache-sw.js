// Retire the former film cache for returning visitors. Keep this URL available.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("gholzad-film-")).map(name => caches.delete(name)));
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
