// Runs in the background on the phone.
// 1. When GitHub sends the daily signal, it checks today's numbers (saved on the phone by reminders.js) and shows a notification.
// 2. It keeps the files of the app on the phone, so the app also opens without internet.

const WORDS = {
  title: ['תזכורת תזונה', 'Nutrition reminder'], none: ['עדיין לא נרשם אוכל היום', 'No food was logged today'],
  good: ['כל היעדים שנבחרו הושגו היום', 'All your chosen goals were reached today'], of: ['מתוך', 'of'],
  low: ['נמוך כבר כמה שבועות', 'Low for weeks'], quiet: ['אין מה לדווח היום', 'Nothing to report today']
};

async function remind() {
  const cache = await caches.open('reminders');
  const saved = await cache.match('today.json');
  const data = saved ? await saved.json() : { lang: 0, rules: [] };
  const lang = data.lang === 1 ? 1 : 0;
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  let body;
  if (!data.any || data.day !== now.toISOString().slice(0, 10)) body = WORDS.none[lang];
  else {
    const below = data.rules.filter((r) => r.now < r.percent);
    body = below.length ? below.map((r) => `${r.name[lang]}: ${r.now}% ${WORDS.of[lang]} ${r.percent}%`).join('\n') : WORDS[data.rules.length ? 'good' : 'quiet'][lang];
  }
  // Nutrients that were low for weeks: added once a week, not every day
  if (data.low && data.low.length) {
    const last = await cache.match('low.json');
    if (!last || Date.now() - await last.json() > 6.5 * 86400000) {
      body += `\n${WORDS.low[lang]}: ${data.low.map((name) => name[lang]).join(', ')}`;
      await cache.put('low.json', new Response(JSON.stringify(Date.now())));
    }
  }
  return self.registration.showNotification(WORDS.title[lang], { body, icon: 'icon-192.png', tag: 'reminder', lang: lang ? 'en' : 'he', dir: lang ? 'ltr' : 'rtl' });
}

// ---------- Works without internet: the files of the app are kept on the phone ----------
// VERSION is the same number as ?v= in index.html. Change both when one of the files changes
const VERSION = 3;
const FILES = ['./', ...['style.css', 'manifest.json', 'recommendations.js', 'foods.js', 'text.js', 'voice.js', 'health.js', 'meals.js', 'supplements.js', 'reminders.js', 'app.js'].map((file) => `${file}?v=${VERSION}`),
  'zxing.min.js', 'fonts/rubik-hebrew-wght-normal.woff2', 'fonts/rubik-latin-wght-normal.woff2', 'icon-180.png', 'icon-192.png'];
const CACHE = 'app-' + VERSION;

async function saveFiles() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
  // The page and the files must be of the same version. If not, the phone tries again next time
  const page = await (await cache.match('./')).text();
  if (!page.includes(`app.js?v=${VERSION}"`)) { await caches.delete(CACHE); throw new Error('The page is of another version'); }
}
async function removeOldFiles() {
  for (const name of await caches.keys()) if (name.startsWith('app-') && name !== CACHE) await caches.delete(name);
}
async function answer(request) {
  const cache = await caches.open(CACHE);
  if (request.mode !== 'navigate') return (await cache.match(request)) || fetch(request);
  // The page itself: the newest one from the internet, or the saved one if there is no connection or it is slow
  const saved = await cache.match('./');
  if (!saved) return fetch(request);
  const tooSlow = new Promise((done) => setTimeout(done, 4000, null));
  const reply = await Promise.race([fetch(request).catch(() => null), tooSlow]);
  return reply && reply.ok ? reply : saved;
}

self.addEventListener('install', (event) => { self.skipWaiting(); event.waitUntil(saveFiles()); });
self.addEventListener('activate', (event) => event.waitUntil(removeOldFiles().then(() => self.clients.claim())));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && new URL(request.url).origin === self.location.origin) event.respondWith(answer(request));
});
self.addEventListener('push', (event) => event.waitUntil(remind()));
self.addEventListener('message', (event) => { if (event.data === 'test') event.waitUntil(remind()); });
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('./'))));
});
