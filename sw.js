self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("shiv-classes"))await caches.delete(k);await self.clients.claim();})()));
// Network only: no private or public page caching.
