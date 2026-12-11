/**
 * ARZA SPORT — Production Asset Cache Service Worker
 * Mitigates high-traffic bandwidth saturation by caching immutable 3D molds (.mirl, .glb),
 * design masks (.fish), fabric bump maps, Draco WASM decoders, and showcase imagery locally
 * (Cache-First) while keeping HTML/JS/CSS always fresh (Network-First).
 */

const ASSET_CACHE_NAME = 'arza-static-assets-v1';
const RUNTIME_CACHE_NAME = 'arza-runtime-v1';

const IMMUTABLE_ASSET_RE = /\.(?:mirl|glb|fish|wasm|woff2|png|jpg|jpeg|webp|svg)(?:\?.*)?$/i;
const IMMUTABLE_PATH_RE = /\/(?:models|designs|fabrics|draco|assets\/showcase)\//i;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(ASSET_CACHE_NAME));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== ASSET_CACHE_NAME && k !== RUNTIME_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Heavy immutable 3D models, .fish masks, fabrics & imagery -> Cache-First
  if (IMMUTABLE_PATH_RE.test(url.pathname) || IMMUTABLE_ASSET_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(ASSET_CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((resp) => {
            if (resp && resp.ok && resp.type === 'basic') {
              cache.put(request, resp.clone()).catch(() => {});
            }
            return resp;
          });
        })
      )
    );
    return;
  }

  // App shell HTML/JS/CSS -> Network-First with cache fallback
  if (request.mode === 'navigate' || /\.(?:js|css|html)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') {
            const copy = resp.clone();
            caches
              .open(RUNTIME_CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(request))
    );
  }
});
