const V = 'sanabel-v5';
const SHELL = ['./', 'manifest.webmanifest'];
const API_HOSTS = ['api.aladhan.com', 'api.alquran.cloud'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('.supabase.co')) return;          // التبرعات والمسؤول: شبكة فقط
  if (req.headers.has('range')) return;                        // الصوت
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(V).then(x => x.put('./', c)); return r; })
      .catch(() => caches.match('./')));
    return;
  }
  if (url.origin === location.origin) {                        // stale-while-revalidate
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (API_HOSTS.includes(url.hostname)) {                      // مواقيت/مصحف: شبكة أولاً وكاش احتياطي
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; })
      .catch(() => caches.match(req)));
  }
});
