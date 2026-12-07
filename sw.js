const CACHE = 'rededicate250-v3';
const TILES = 'rededicate250-tiles';
const MAX_TILES = 600;
const TILE_HOST = 'https://tile.openstreetmap.org/';
const DATA_URL = new URL('data/directory.json', self.registration.scope).href;

const CORE = [
  './',
  'style.css',
  'app.js',
  'data/directory.json',
  'vendor/leaflet/leaflet.js',
  'vendor/leaflet/leaflet.css',
];
const OPTIONAL = [
  'credits.html',
  'pwa.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'vendor/leaflet/images/layers.png',
  'vendor/leaflet/images/layers-2x.png',
  'vendor/leaflet/images/marker-icon.png',
  'vendor/leaflet/images/marker-icon-2x.png',
  'vendor/leaflet/images/marker-shadow.png',
];

const fresh = (url) => new Request(url, { cache: 'reload' });

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(fresh));
    await Promise.allSettled(OPTIONAL.map((u) => cache.add(fresh(u))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== CACHE && key !== TILES) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.url.startsWith(TILE_HOST)) {
    event.respondWith(tile(event));
  } else if (url.origin === location.origin) {
    if (request.mode === 'navigate' || url.origin + url.pathname === DATA_URL) {
      event.respondWith(networkFirst(request));
    } else {
      event.respondWith(staleWhileRevalidate(event));
    }
  }
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.status === 200) await cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true })
      || (request.mode === 'navigate' && await cache.match('./'));
    return hit || Response.error();
  }
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(event.request);
  const update = fetch(event.request).then(async (res) => {
    if (res.status === 200) await cache.put(event.request, res.clone());
    return res;
  });
  if (hit) {
    event.waitUntil(update.catch(() => {}));
    return hit;
  }
  return update.catch(() => Response.error());
}

async function tile(event) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(event.request);
  if (hit) return hit;
  try {
    const res = await fetch(event.request);
    if (res.ok || res.type === 'opaque') {
      await cache.put(event.request, res.clone());
      event.waitUntil(trim(cache));
    }
    return res;
  } catch (err) {
    return Response.error();
  }
}

async function trim(cache) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_TILES)).map((k) => cache.delete(k)));
}
