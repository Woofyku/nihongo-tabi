/* Généré à la construction : met en cache tout le site pour réviser hors ligne. */
const CACHE = 'nihongo-tabi-__VERSION__';
const FILES = __FILES__;
const HOME = new URL('./', self.location).pathname;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nihongo-tabi-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Une autre page du même domaine, comme un lien d'invitation, va au serveur.
  if (e.request.mode === 'navigate' && url.pathname !== HOME && url.pathname !== `${HOME}index.html`) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true })).then((hit) => hit ?? fetch(e.request)));
});
