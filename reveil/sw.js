// Hors ligne pour le réveil seul. Les gros fichiers viennent du cache, le reste du réseau d'abord.
const CACHE = 'reveil-danse-1';
const GROS = ['vendor/vision_bundle.mjs', 'vendor/vision_wasm_internal.js', 'vendor/vision_wasm_internal.wasm', 'vendor/pose_landmarker_lite.task'];
const PAGE = ['./', 'style.css', 'app.js', 'danse.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...PAGE, ...GROS])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('reveil-danse-') && n !== CACHE).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const cache = () => caches.match(e.request, { ignoreSearch: true });
  // Le jeu voisin vide parfois tous les caches du site : on remet donc en cache à chaque passage.
  const reseau = () => fetch(e.request).then((r) => {
    if (r.ok && r.status === 200) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copie))); }
    return r;
  });
  e.respondWith(u.pathname.includes('/vendor/') ? cache().then((r) => r || reseau())
    : reseau().catch(() => cache().then((r) => r || Response.error())));
});
