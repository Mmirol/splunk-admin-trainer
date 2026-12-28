/* Cache only application assets; question bank and progress stay in IndexedDB. */
'use strict';
const PREFIX = 'splunk-admin-trainer:' + self.registration.scope + ':';
const CACHE = PREFIX + '1.0.0';
const PATHS = ['./','./index.html','./style.css','./core.js','./app.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const ASSETS = PATHS.map(p => new URL(p,self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url => new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const bare = url.origin + url.pathname;
  if (!ASSETS.includes(bare)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(bare);
    return saved || fetch(req);
  })());
});
