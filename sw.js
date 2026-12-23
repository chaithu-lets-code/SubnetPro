const CACHE_VERSION = 'subnetlab-pro-v2';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const BASE_URL = new URL('./', self.registration.scope);

async function discoverProjectAssets() {
  const indexUrl = new URL('index.html', BASE_URL);
  const response = await fetch(indexUrl.toString(), { cache: 'reload' });
  if (!response.ok) throw new Error(`Unable to discover assets: ${response.status}`);
  const html = await response.text();
  const assets = new Set([
    './',
    './index.html',
    './manifest.webmanifest',
    './icons/subnetlab-icon.svg',
  ]);

  const matches = html.matchAll(/(?:href|src)=["']([^"'#]+)["']/g);
  for (const match of matches) {
    const ref = match[1];
    if (ref.startsWith('http://') || ref.startsWith('https://') || ref.startsWith('//') || ref.startsWith('data:')) continue;
    if (ref.startsWith('#') || ref.startsWith('mailto:')) continue;
    assets.add(ref.startsWith('/') ? `.${ref}` : ref);
  }

  return [...assets].map(ref => new URL(ref, BASE_URL).toString());
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE);
    await cache.addAll([
      new URL('./', BASE_URL).toString(),
      new URL('./index.html', BASE_URL).toString(),
      new URL('./manifest.webmanifest', BASE_URL).toString(),
      new URL('./icons/subnetlab-icon.svg', BASE_URL).toString(),
    ]);

    try {
      const assets = await discoverProjectAssets();
      await Promise.allSettled(assets.map(url => cache.add(url)));
    } catch (error) {
      console.warn('PWA asset discovery partially failed:', error);
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('subnetlab-pro-v') && name !== CORE_CACHE && name !== RUNTIME_CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const networkResponse = await fetch(request);
        const cache = await caches.open(CORE_CACHE);
        await cache.put(new URL('./index.html', BASE_URL).toString(), networkResponse.clone());
        return networkResponse;
      } catch (_) {
        const cache = await caches.open(CORE_CACHE);
        return (await cache.match(new URL('./index.html', BASE_URL).toString()))
          || (await cache.match(request))
          || new Response('SubnetLab Pro is offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }

  const isCodeAsset = /\.(js|css)$/.test(url.pathname);
  if (isCodeAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        const cached = await cache.match(request);
        if (cached) return cached;
        const coreCache = await caches.open(CORE_CACHE);
        return (await coreCache.match(request)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached = await cache.match(request);

    const networkPromise = fetch(request).then(async response => {
      if (response.ok) await cache.put(request, response.clone());
      return response;
    }).catch(() => null);

    if (cached) {
      event.waitUntil(networkPromise);
      return cached;
    }

    const networkResponse = await networkPromise;
    if (networkResponse) return networkResponse;

    const coreCache = await caches.open(CORE_CACHE);
    return (await coreCache.match(request)) || Response.error();
  })());
});
