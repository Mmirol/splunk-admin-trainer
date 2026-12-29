/* Cache only application assets; question bank and progress stay in IndexedDB. */
'use strict';
const VERSION = '1.1.0';
const PREFIX = 'splunk-admin-trainer:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const PATHS = ['./','./index.html','./style.css?v='+VERSION,'./core.js?v='+VERSION,'./app.js?v='+VERSION,'./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const ASSETS = new Map(PATHS.map(path=>{const url=new URL(path,self.registration.scope);return [url.origin+url.pathname,url.href];}));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Complete shell before activating; do not touch the previous active cache on failure.
    await cache.addAll([...ASSETS.values()].map(url => new Request(url,{cache:'reload'})));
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
  const key = ASSETS.get(url.origin+url.pathname);
  if (!key) return;
  const requestedVersion=url.searchParams.get('v');
  if(requestedVersion && requestedVersion!==VERSION) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    return saved || fetch(req);
  })());
});
