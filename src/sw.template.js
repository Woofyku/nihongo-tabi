/* Généré à la construction : met en cache tout le site pour réviser hors ligne. */
const CACHE = 'nihongo-tabi-__VERSION__', WORN = 'nihongo-tabi-themes';
const FILES = __FILES__;
/* Les thèmes au choix : gardés quand on les a demandés une fois, dans un cache qui survit aux mises à jour. */
const THEMES = __THEMES__.map((f) => new URL(f, self.location).href);
const HOME = new URL('./', self.location).pathname;
const bare = (url) => url.replace(/-[\w-]{8}(?=\.\w+$)/, '');
/* Nouvelle version : les fichiers du thème déjà porté arrivent avec elle, sinon il manquerait hors ligne. */
async function follow() {
  const cache = await caches.open(WORN), had = (await cache.keys()).map((r) => r.url);
  await Promise.all(THEMES.filter((u) => !had.includes(u) && had.some((h) => bare(h) === bare(u))).map((u) => cache.add(u).catch(() => undefined)));
}
self.addEventListener('install', (e) => e.waitUntil(Promise.all([follow(), caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))])));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nihongo-tabi-') && k !== CACHE && k !== WORN).map((k) => caches.delete(k))))
    .then(() => caches.open(WORN)).then(async (c) => { for (const r of await c.keys()) if (!THEMES.includes(r.url)) await c.delete(r); }).then(() => self.clients.claim()),
));
async function theme(request) {
  const cache = await caches.open(WORN), hit = await cache.match(request, { ignoreVary: true });
  if (hit) return hit;
  const answer = await fetch(request);
  if (answer.ok) await cache.put(request, answer.clone());
  return answer;
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Le défi à deux se joue en direct : rien à garder.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(`${HOME}defi/`)) return;
  // Une autre page du même domaine, comme un lien d'invitation, va au serveur.
  if (e.request.mode === 'navigate' && url.pathname !== HOME && url.pathname !== `${HOME}index.html`) return;
  if (THEMES.includes(url.href)) { e.respondWith(theme(e.request)); return; }
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true })).then((hit) => hit ?? fetch(e.request)));
});
