/* Racine : fonctionne hors connexion. La page est toujours demandée au réseau d'abord, donc une nouvelle version d'index.html arrive toute seule. */
const CACHE = 'racine-v3';
const PAGE = ['./', './manifest.webmanifest'];
const K = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
const EXTERNE = [K + 'katex.min.js', K + 'katex.min.css', ...['Main-Regular', 'Main-Bold', 'Main-Italic', 'Math-Italic', 'AMS-Regular', 'Caligraphic-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'].map(f => K + 'fonts/KaTeX_' + f + '.woff2')];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([...PAGE, ...EXTERNE].map(u => c.add(u).catch(() => {})))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('racine-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith('http')) return;
  const page = r.mode === 'navigate', ici = r.url.startsWith(self.registration.scope);
  e.respondWith((async () => {
    const c = await caches.open(CACHE), cle = page ? './' : r;
    const garde = x => { if (x && (x.ok || x.type === 'opaque')) c.put(cle, x.clone()).catch(() => {}); return x; };
    if (page || ici) {
      try { return garde(await fetch(page ? r.url : r, { cache: 'no-cache' })); }
      catch (err) { return (await c.match(cle, { ignoreSearch: true })) || Response.error(); }
    }
    return (await c.match(r.url)) || garde(await fetch(r));
  })());
});
