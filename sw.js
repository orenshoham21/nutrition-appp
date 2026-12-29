// Runs in the background on the phone. When GitHub sends the daily signal,
// it checks today's numbers (saved on the phone by reminders.js) and shows a notification.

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

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('push', (event) => event.waitUntil(remind()));
self.addEventListener('message', (event) => { if (event.data === 'test') event.waitUntil(remind()); });
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('./'))));
});
