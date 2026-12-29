// Reminders when a goal is below the percent the user chose.
// 1. Inside the app: a note at the top of the diary after the reminder time.
// 2. On the phone when the app is closed: a push notification (sent by send.js on GitHub, shown by sw.js).

const RULE_KEYS = Object.keys(NUTRIENTS).filter((key) => !['sodium', 'sugar', 'satfat', 'cholesterol'].includes(key));

function belowGoals() {
  const goal = targets();
  if (!goal) return [];
  const { sum } = totals(diary[today()] || []);
  return rules.filter((r) => goal[r.key] && (sum[r.key] || 0) < goal[r.key] * r.percent / 100)
    .map((r) => ({ ...r, now: Math.floor((sum[r.key] || 0) / goal[r.key] * 100) }));
}

function reminderBanner() {
  if (date !== today() || new Date().getHours() < remindHour) return '';
  const list = belowGoals();
  if (!list.length) return '';
  return `<div class="note bell">${icon('bell')}<div><b>${t('below')}</b>${list.map((r) =>
    `<p>${NUTRIENTS[r.key][lang]}: <bdi>${r.now}%</bdi> ${t('outOf')} <bdi>${r.percent}%</bdi></p>`).join('')}</div></div>`;
}

// Leaves today's numbers where the service worker (sw.js) can read them. They never leave the phone
function shareWithReminders() {
  if (!('caches' in window)) return;
  const goal = targets() || {};
  const { sum } = totals(diary[today()] || []);
  const data = {
    day: today(), lang, any: (diary[today()] || []).some((e) => e.meal !== 'supp'),
    rules: rules.filter((r) => goal[r.key]).map((r) => ({ name: NUTRIENTS[r.key].slice(0, 2), percent: r.percent, now: Math.floor((sum[r.key] || 0) / goal[r.key] * 100) })),
    low: longLow().map((x) => NUTRIENTS[x.key].slice(0, 2))
  };
  caches.open('reminders').then((cache) => cache.put('today.json', new Response(JSON.stringify(data)))).catch(() => {});
}

// ---------- Phone notifications ----------
const toText = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// The key pair that proves that a notification comes from the user's own GitHub
async function pushKeys() {
  let keys = load('pushKeys', null);
  if (!keys) {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
    keys = {
      publicKey: toText(await crypto.subtle.exportKey('raw', pair.publicKey)),
      privateKey: (await crypto.subtle.exportKey('jwk', pair.privateKey)).d
    };
    store('pushKeys', keys);
  }
  return keys;
}

async function turnOnPush() {
  // Safari accepts the question only right after a tap, so it comes first
  if (await Notification.requestPermission() !== 'granted') throw new Error('denied');
  const keys = await pushKeys();
  const worker = await navigator.serviceWorker.ready;
  const old = await worker.pushManager.getSubscription();
  if (old) await old.unsubscribe();
  const subscription = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keys.publicKey });
  store('pushTo', subscription.toJSON());
}

// Everything send.js needs, as one text to paste into a GitHub secret
function pushCode() {
  const { endpoint, keys } = load('pushTo', {});
  return JSON.stringify({
    subscription: { endpoint, keys }, ...load('pushKeys', {}), hour: remindHour,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, site: location.origin + location.pathname
  });
}
// https://name.github.io/repo/ -> https://github.com/name/repo/settings/secrets/actions
function secretsPage() {
  const owner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : null;
  const repo = location.pathname.split('/')[1];
  return owner && repo ? `https://github.com/${owner}/${repo}/settings/secrets/actions` : 'https://github.com';
}

function showReminders() {
  const ready = canPush() && Notification.permission === 'granted' && load('pushTo', null);
  screen.innerHTML = `${topBar(t('reminders'))}
    <p class="muted pad">${t('remindersNote')}</p>
    <section class="card">${rules.map((r, i) => `<div class="rule"><select data-key="${i}" aria-label="${t('goal')}">${options(RULE_KEYS.map((k) => [k, NUTRIENTS[k][lang]]), r.key)}</select>
        <span class="muted">${t('remindMe')}</span><select data-percent="${i}" aria-label="%">${options([...new Set([10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100, r.percent])].sort((a, b) => a - b).map((x) => [x, x + '%']), r.percent)}</select>
        <button class="round" data-remove="${i}" aria-label="${t('remove')}">${icon('trash')}</button></div>`).join('') || `<p class="muted">${t('noRules')}</p>`}
      <button class="secondary" id="addRule">${t('addRule')}</button></section>
    <section class="card"><label class="line2">${t('remindAt')}<select id="hour">${options(Array.from({ length: 12 }, (x, i) => i + 12).map((h) => [h, h + ':00']), remindHour)}</select></label></section>
    <section class="card"><h2>${t('push')}</h2><p class="muted">${t('pushNote')}</p>
      ${!canPush() ? `<p class="hint">${t('pushHome')}</p>` : `<button class="${ready ? 'secondary' : 'primary'}" id="turnOn">${t(ready ? 'pushTest' : 'pushOn')}</button>`}
      ${ready ? `<ol class="steps"><li>${t('pushStep1')} <button class="secondary" id="copyCode">${t('copy')}</button></li><li>${t('pushStep2')} <a class="secondary" href="${secretsPage()}" target="_blank" rel="noopener">${t('openGithub')}</a></li></ol>
        <p class="muted">${t('pushAgain')}</p><p class="hint">${t('pushPrivate')}</p>` : ''}</section>`;
  const save = () => { store('rules', rules); store('remindHour', remindHour); shareWithReminders(); };
  on('#addRule', () => {
    const free = ['protein', 'kcal', 'fiber', ...RULE_KEYS].find((key) => !rules.some((r) => r.key === key));
    rules.push({ key: free || 'protein', percent: 80 });
    save();
    render();
  });
  on('[data-key]', (el) => { rules[el.dataset.key].key = el.value; save(); }, 'change');
  on('[data-percent]', (el) => { rules[el.dataset.percent].percent = Number(el.value); save(); }, 'change');
  on('[data-remove]', (el) => { rules.splice(el.dataset.remove, 1); save(); render(); });
  $('#hour').onchange = () => { remindHour = Number($('#hour').value); save(); };
  on('#turnOn', async () => {
    if (ready) { (await navigator.serviceWorker.ready).active.postMessage('test'); return; }
    try { await turnOnPush(); render(); } catch (error) { toast(t(error.message === 'denied' ? 'pushDenied' : 'pushFailed')); }
  });
  on('#copyCode', async () => {
    try { await navigator.clipboard.writeText(pushCode()); toast(t('copied')); } catch (error) { prompt(t('copy'), pushCode()); }
  });
}

// sw.js shows the notifications and keeps the app working offline. update() looks for a newer version on every start
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then((worker) => worker.update()).catch(() => {});
