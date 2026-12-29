// ---------- Saved data. Everything the user saves stays on the phone ----------
function load(key, empty) { return JSON.parse(localStorage.getItem(key)) || empty; }
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { toast(t('full')); }
}

let lang = load('lang', 0);               // 0 = Hebrew, 1 = English
let diary = load('diary', {});            // date -> list of entries
let myFoods = load('myFoods', []);
let favorites = load('favorites', []);
let profile = load('profile', {});
let weights = load('weights', {});        // date -> kg
let rules = load('rules', []);            // reminders: { key, percent }
let remindHour = load('remindHour', 20);
let myMeals = load('myMeals', []);        // see meals.js
let supplements = load('supplements', []); // see supplements.js

const $ = (selector) => document.querySelector(selector);
const screen = $('#screen');
const t = (key) => TEXT[key][lang];
const round = (x) => Math.round(x * 100) / 100;
// "154 kcal" keeps its order also inside a Hebrew sentence
const kcalText = (x) => `<bdi dir="ltr">${x} kcal</bdi>`;
// Stops text from a barcode database or the user being read as HTML
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Runs a function when one of the matching elements is tapped (or changed)
function on(selector, action, event = 'click') {
  screen.querySelectorAll(selector).forEach((el) => el.addEventListener(event, () => action(el)));
}

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  diary: '<path d="M6 3h11a2 2 0 012 2v14a2 2 0 01-2 2H6zM6 3v18M10 8h5M10 12h5"/>', nutrients: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  weight: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9a6 6 0 018 0l-2.500 3h-3z"/>', profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>', scan: '<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8 8v8M12 8v8M16 8v8"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  star: '<path d="M12 4l2.500 5.200 5.500.8-4 4 1 5.700-5-2.800-5 2.800 1-5.700-4-4 5.500-.8z"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.500 2h-15zM10 21h4"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  down: '<path d="M6 9l6 6 6-6"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', alert: '<path d="M12 4L2.500 20h19zM12 10v4.500M12 17.300v.2"/>',
  meal: '<path d="M3 11h18a9 9 0 01-18 0zM8 8c-1-1.500 1-2 0-4M12 8c-1-1.500 1-2 0-4M16 8c-1-1.500 1-2 0-4"/>',
  ideas: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z"/>'
};
const icon = (name) => `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

// ---------- Dates ----------
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function addDays(day, count) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}
const daysBetween = (a, b) => (new Date(b) - new Date(a)) / 86400000;
function dayName(day) {
  if (day === today()) return t('today');
  if (day === addDays(today(), -1)) return t('yesterday');
  return new Date(day + 'T00:00:00Z').toLocaleDateString(lang === 0 ? 'he-IL' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}
let date = today();
let openedOn = date;

// ---------- Foods ----------
// foods.js keeps the values as a list to save space. Here they become { kcal: 120, ... }
const VERSIONS = new Map();               // id of one cooking method -> { food, version }
for (const food of FOODS) {
  for (const version of food.preps) {
    version.n = Object.fromEntries(FOOD_COLUMNS.map((key, i) => [key, version.n[i]]));
    VERSIONS.set(version.id, { food, version });
  }
}
// A food the user added, in the same shape as the built-in foods
function ownAsFood(own) {
  return {
    id: own.id, own: true, cat: 'mine', he: own.he || own.en, en: own.en || own.he,
    preps: [{ id: own.id, prep: 'plain', n: own.n, units: (own.units || []).map((u) => [u.he, u.en, u.g]) }]
  };
}
let foodsCache = null, namesCache = null, historyCache = null;
const allFoods = () => foodsCache = foodsCache || myFoods.map(ownAsFood).concat(FOODS);
const allNames = () => namesCache = namesCache || buildNames(allFoods());
const foodName = (x) => (lang === 0 ? x.he : x.en) || x.he || x.en;
function findVersion(id) {
  if (VERSIONS.has(id)) return VERSIONS.get(id);
  const food = allFoods().find((f) => f.id === id);
  return food && { food, version: food.preps[0] };
}
function prepName(prep, cat) {
  if (prep === 'raw' && ['vegetables', 'fruit', 'legumes'].includes(cat)) return FRESH[lang];
  if (prep === 'raw' && cat === 'nuts') return NOT_TOASTED[lang];
  return (PREPS[prep] || PREPS.plain)[lang];
}

function saveDiary() { historyCache = null; store('diary', diary); shareWithReminders(); }
function saveFoods() { foodsCache = namesCache = null; store('myFoods', myFoods); }

// Old entries keep their own values, new entries point to the food table
const entryValues = (e) => e.n || (VERSIONS.has(e.id) ? VERSIONS.get(e.id).version.n : {});
const entryKcal = (e) => Math.round((entryValues(e).kcal || 0) * e.grams / 100);
function entryPrep(e) {
  const known = e.id && VERSIONS.get(e.id);
  return known ? prepName(known.version.prep, known.food.cat) : '';
}
function amountText(amount, unit, grams) {
  const name = unit[lang];
  const isGrams = unit[1] === TEXT.grams[1];
  return isGrams ? `${round(amount)} ${t('g')}` : `${round(amount)} × ${name} (${Math.round(grams)} ${t('g')})`;
}
const entryText = (e) => e.meal === 'supp' ? `${round(e.amount)} × ${e.unit[lang]}` : [amountText(e.amount, e.unit, e.grams), entryPrep(e)].filter(Boolean).join(' · ');

function makeEntry(food, version, amount, unit, meal) {
  const entry = {
    id: version.id, he: food.he, en: food.en, amount, meal,
    grams: amount * (unit ? unit[2] : 1), unit: unit ? [unit[0], unit[1]] : [...TEXT.grams]
  };
  if (!VERSIONS.has(version.id)) entry.n = version.n;
  return entry;
}
function addEntries(entries) {
  diary[date] = (diary[date] || []).concat(entries);
  saveDiary();
  toast(entries.length === 1 ? `${t('added')}: ${foodName(entries[0])}` : `${t('added')}: ${entries.length}`, () => {
    diary[date] = (diary[date] || []).filter((e) => !entries.includes(e));
    saveDiary();
    render();
  });
}

// Every food that was logged, newest first, each one once
function pastFoods() {
  if (historyCache) return historyCache;
  const seen = new Set(), list = [];
  for (const day of Object.keys(diary).sort().reverse()) {
    for (const e of [...diary[day]].reverse()) {
      if (e.meal === 'supp') continue;
      const key = e.id || e.he + e.en;
      if (!seen.has(key)) { seen.add(key); list.push(e); }
    }
  }
  return historyCache = list;
}
const lastUsed = (food) => pastFoods().find((e) => food.preps.some((p) => p.id === e.id));

// ---------- Daily targets ----------
// Calories by the Mifflin-St Jeor formula, protein 1.6 g per kg
function targets() {
  const p = profile;
  if (!p.weight || !p.height || !p.age) return null;
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const factor = { act1: 1.2, act2: 1.375, act3: 1.55, act4: 1.725 }[p.activity];
  const change = { lose: -500, keep: 0, gain: 300 }[p.goal];
  const kcal = Math.round(p.myKcal || bmr * factor + change);
  const protein = Math.round(1.6 * (p.proteinBase === 'goalW' && p.goalWeight ? p.goalWeight : p.weight));
  const fat = Math.round(kcal * 0.3 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs, ...recommendedFor(p.sex, p.age) };
}
// Lowest daily calories to eat without a doctor or dietitian
const lowestKcal = () => (profile.sex === 'male' ? 1500 : 1200);
function lowWarning() {
  const goal = targets();
  return goal && goal.kcal < lowestKcal() ? `<p class="note warn">${t('tooLow').replace('{x}', lowestKcal())}</p>` : '';
}

// Sum of all the values in a list of entries
function totals(list) {
  const sum = {}, missing = {};
  for (const entry of list) {
    const n = entryValues(entry);
    for (const key in NUTRIENTS) {
      if (n[key] == null) missing[key] = missing[key] || entry.meal !== 'supp';
      else sum[key] = (sum[key] || 0) + n[key] * entry.grams / 100;
    }
  }
  for (const key in missing) if (!missing[key]) delete missing[key];
  return { sum, missing };
}

// ---------- Moving between screens ----------
const TABS = ['diary', 'nutrients', 'ideas', 'weight', 'profile'];
let stack = [{ name: 'diary' }];
let leave = null;                         // what to stop when leaving a screen (camera, microphone)

function render() {
  if (leave) leave();
  leave = null;
  const here = stack[stack.length - 1];
  document.documentElement.lang = lang === 0 ? 'he' : 'en';
  document.documentElement.dir = lang === 0 ? 'rtl' : 'ltr';
  const isTab = stack.length === 1;
  document.body.classList.toggle('sub', !isTab);
  const tab = (name) => `<button data-tab="${name}" class="${here.name === name ? 'active' : ''}" ${here.name === name ? 'aria-current="page"' : ''}>${icon(name)}<span>${t(name === 'weight' ? 'weightTab' : name)}</span></button>`;
  $('#tabs').innerHTML = TABS.map(tab).join('') + `<button data-tab="add" class="main" aria-label="${t('addFood')}">${icon('plus')}</button>`;
  $('#tabs').querySelectorAll('button').forEach((b) => b.onclick = () => (b.dataset.tab === 'add' ? openAdd() : openTab(b.dataset.tab)));
  SCREENS[here.name](here.data || {});
  screen.querySelectorAll('[data-back]').forEach((b) => b.onclick = goBack);
}
function openTab(name) {
  stack = [{ name }];
  window.history.replaceState({ depth: 0 }, '');
  render();
  scrollTo(0, 0);
}
function go(name, data) {
  stack[stack.length - 1].scroll = scrollY;
  stack.push({ name, data });
  window.history.pushState({ depth: stack.length - 1 }, '');
  render();
  scrollTo(0, 0);
}
// Shows another screen in place of this one, so "go back" skips this one
function swap(name, data) {
  stack[stack.length - 1] = { name, data };
  render();
  scrollTo(0, 0);
}
function goBack() { window.history.back(); }
// Runs for the go back buttons and also for the iPhone swipe
window.addEventListener('popstate', (event) => {
  const depth = (event.state && event.state.depth) || 0;
  if (stack.length - 1 <= depth) return;
  stack = stack.slice(0, depth + 1);
  render();
  scrollTo(0, stack[stack.length - 1].scroll || 0);
});

const topBar = (title, side = '') => `<header class="top"><button class="round" data-back aria-label="${t('back')}">${icon('back')}</button><h1>${title}</h1><div class="side">${side}</div></header>`;

let toastTimer;
function toast(text, undo) {
  const box = $('#toast');
  box.innerHTML = `<span>${safe(text)}</span>${undo ? `<button>${t('undo')}</button>` : ''}`;
  box.classList.add('show');
  if (undo) box.querySelector('button').onclick = () => { box.classList.remove('show'); undo(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 4500);
}

const chips = (attribute, list, chosen) => list.map(([value, text]) =>
  `<button class="chip ${String(value) === String(chosen) ? 'on' : ''}" aria-pressed="${String(value) === String(chosen)}" data-${attribute}="${safe(value)}">${safe(text)}</button>`).join('');
const options = (list, chosen) => list.map(([value, text]) => `<option value="${safe(value)}" ${String(value) === String(chosen) ? 'selected' : ''}>${safe(text)}</option>`).join('');

function dateBar() {
  return `<div class="days">
    <button class="round" data-day="-1" aria-label="${t('prevDay')}">${icon('back')}</button>
    <label class="day">${dayName(date)}${icon('down')}<input type="date" id="date" value="${date}" aria-label="${t('day')}"></label>
    <button class="round" data-day="1" aria-label="${t('nextDay')}">${icon('next')}</button></div>`;
}
function dateButtons() {
  on('[data-day]', (b) => { date = addDays(date, Number(b.dataset.day)); render(); });
  $('#date').onchange = () => { if ($('#date').value) { date = $('#date').value; render(); } };
}

// ---------- Diary ----------
function mealNow() {
  const hour = new Date().getHours();
  return hour >= 5 && hour < 11 ? 'breakfast' : hour >= 11 && hour < 16 ? 'lunch' : hour >= 18 && hour < 23 ? 'dinner' : 'snack';
}

function showDiary() {
  const goal = targets();
  const list = diary[date] || [];
  const before = diary[addDays(date, -1)] || [];
  const { sum } = totals(list);
  const kcal = Math.round(sum.kcal || 0);
  const part = goal ? Math.min(1, kcal / goal.kcal) : 0;
  const circle = 2 * Math.PI * 52;
  const macro = (key) => {
    const have = Math.round(sum[key] || 0), want = goal && goal[key];
    return `<div class="macro"><div><span>${NUTRIENTS[key][lang]}</span><span><b>${have}</b>${want ? ' / ' + want : ''} ${t('g')}</span></div>
      <div class="line"><i style="width:${want ? Math.min(100, have / want * 100) : 0}%"></i></div></div>`;
  };
  const difference = goal ? goal.kcal - kcal : 0;
  screen.innerHTML = `<header class="hero">${dateBar()}
      <div class="sum"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" class="fill" stroke-dasharray="${part * circle} ${circle}"/></svg>
        <div><b>${goal ? Math.abs(difference).toLocaleString('en') : kcal.toLocaleString('en')}</b><span>${goal ? t(difference >= 0 ? 'left' : 'over') : t('eaten')}</span></div></div>
        <div class="macros">${macro('protein')}${macro('carbs')}${macro('fat')}</div></div>
      ${goal ? `<p class="eaten">${NUTRIENTS.kcal[lang]}: ${kcal.toLocaleString('en')} ${t('outOf')} ${goal.kcal.toLocaleString('en')}</p>` : ''}
    </header>
    ${goal ? '' : `<button class="note link" id="fill">${t('fillProfile')}<b>${t('toProfile')}</b></button>`}
    ${lowWarning()}${backupBanner()}${longLowBanner()}${reminderBanner()}
    ${SECTIONS.map((meal) => {
      const mine = list.map((e, i) => [e, i]).filter(([e]) => e.meal === meal);
      const total = mine.reduce((all, [e]) => all + entryKcal(e), 0);
      return `<section class="card"><div class="cardhead"><h2>${t(meal)}</h2><span class="muted">${mine.length && meal !== 'supp' ? kcalText(total) : ''}</span>
          <button class="round soft" data-meal="${meal}" aria-label="${meal === 'supp' ? t('suppAdd') : `${t('addFood')}: ${t(meal)}`}">${icon('plus')}</button></div>
        ${mine.map(([e, i]) => `<button class="item" data-entry="${i}"><span><b>${safe(foodName(e))}</b><small>${safe(entryText(e))}</small></span><span class="kcal">${meal === 'supp' ? '' : entryKcal(e)}</span></button>`).join('')}
        ${mine.length > 1 && meal !== 'supp' ? `<button class="textbutton" data-savemeal="${meal}">${icon('meal')}${t('saveMeal')}</button>` : ''}
        ${!mine.length && before.some((e) => e.meal === meal) ? `<button class="textbutton" data-copy="${meal}">${icon('copy')}${t('copyYesterday')}</button>` : !mine.length ? `<p class="muted empty">${t(meal === 'supp' ? 'emptySupp' : 'emptyMeal')}</p>` : ''}</section>`;
    }).join('')}`;
  dateButtons();
  on('#fill', () => openTab('profile'));
  on('#longLow', openLongLow);
  on('[data-meal]', (b) => (b.dataset.meal === 'supp' ? go('supplements') : openAdd(b.dataset.meal)));
  on('[data-entry]', (b) => { const entry = list[b.dataset.entry]; if (entry.meal === 'supp') go('supplements'); else go('food', { entry }); });
  on('[data-savemeal]', (b) => go('meal', { items: list.filter((e) => e.meal === b.dataset.savemeal) }));
  on('#backupNow', exportBackup);
  on('#backupLater', () => { store('backupLater', today()); render(); });
  on('[data-copy]', (b) => {
    addEntries(before.filter((e) => e.meal === b.dataset.copy).map((e) => ({ ...e })));
    render();
  });
}

// ---------- Vitamins, minerals and the rest ----------
let period = 'day';
function showNutrients() {
  const goal = targets();
  let list = diary[date] || [], days = 1;
  if (period === 'week') {
    const logged = [0, 1, 2, 3, 4, 5, 6].map((k) => diary[addDays(date, -k)] || []).filter((x) => x.some((e) => e.meal !== 'supp'));
    days = logged.length;
    list = logged.flat();
  }
  const { sum, missing } = totals(list);
  const have = (key) => (sum[key] || 0) / (days || 1);
  const amounts = (key) => `${round(have(key))}${goal && goal[key] ? ' / ' + goal[key] : ''} ${NUTRIENTS[key][2]}`;
  const star = (key) => (missing[key] ? ' *' : '');
  const plainRow = (key) => {
    const want = goal && goal[key];
    return `<div class="nrow"><div><span>${NUTRIENTS[key][lang]}${star(key)}</span><bdi dir="ltr">${amounts(key)}</bdi></div>
      ${want ? `<div class="line"><i class="${key === 'kcal' && have(key) > want ? 'high' : ''}" style="width:${Math.min(100, have(key) / want * 100)}%"></i></div>` : ''}</div>`;
  };
  // Bars on a scale of 0-150%, with a line at 100% of the recommended amount
  const graph = (group) => `<section class="card"><h2>${t(group)}</h2>
    ${goal ? `<p class="muted">${t('ofDaily')}</p><div class="graph"><div class="scale" aria-hidden="true"><span style="inset-inline-start:0">0</span><span style="inset-inline-start:33.33%">50%</span><span style="inset-inline-start:66.66%"><b>100%</b></span></div>
    ${GROUPS[group].map((key) => {
      const percent = Math.round(have(key) / goal[key] * 100);
      const name = `<span>${NUTRIENTS[key][lang]}${star(key)}</span><small dir="ltr">${amounts(key)}</small>`;
      return `${IDEA_KEYS.includes(key) ? `<button class="gname" data-ideas="${key}">${name}</button>` : `<div class="gname">${name}</div>`}
        <div class="gbar" role="img" aria-label="${NUTRIENTS[key][lang]} ${percent}%"><i class="${key === 'sodium' && percent > 100 ? 'high' : ''}" style="width:${Math.min(100, percent / 1.5)}%"></i></div><b class="gvalue">${percent}%</b>`;
    }).join('')}</div>${group === 'minerals' ? `<p class="muted">${t('sodiumNote')}</p>` : ''}` : GROUPS[group].map(plainRow).join('')}</section>`;
  screen.innerHTML = `<header class="hero small">${dateBar()}<div class="switch">${chips('period', [['day', t('day')], ['week', t('week')]], period)}</div></header>
    ${goal ? '' : `<button class="note link" id="fill">${t('fillProfile')}<b>${t('toProfile')}</b></button>`}
    ${period === 'week' ? `<p class="note">${days ? `${days} ${t('daysLogged')}` : t('noDays')}</p>` : ''}
    ${longLowCard()}
    ${goal ? `<p class="muted pad">${t('tapForIdeas')}</p>` : ''}
    ${graph('vitamins')}${graph('minerals')}
    <section class="card"><h2>${t('macros')}</h2>${GROUPS.macros.map(plainRow).join('')}</section>
    ${Object.keys(missing).length ? `<p class="muted pad">* ${t('missing')}</p>` : ''}`;
  dateButtons();
  on('#fill', () => openTab('profile'));
  on('[data-period]', (b) => { period = b.dataset.period; render(); });
  on('[data-ideas]', (b) => go('ideas', { key: b.dataset.ideas }));
}

// ---------- Add food ----------
let addState = { q: '', cat: 'history', meal: 'snack' };
function openAdd(meal) {
  addState = { q: '', cat: 'history', meal: meal || mealNow() };
  go('add');
}
const mealSelect = () => `<label class="mealselect"><select id="meal" aria-label="${t('meal')}">${options(MEALS.map((m) => [m, t(m)]), addState.meal)}</select>${icon('down')}</label>`;

// Search in both languages, without caring about quote marks, plurals or final letters
function searchFoods(q) {
  const wanted = words(q).filter((w) => w !== ',');
  const extra = {};
  for (const name of allNames()) if (name.short) extra[name.food.id] = (extra[name.food.id] || '') + ' ' + name.words.join(' ');
  const found = [];
  for (const food of allFoods()) {
    const he = words(food.he).join(' '), en = words(food.en).join(' ');
    const all = `${he} ${en} ${extra[food.id] || ''}`;
    if (!wanted.every((w) => all.includes(w) || (w.length > 3 && all.includes(stem(w))))) continue;
    const start = wanted.join(' ');
    found.push([(he.startsWith(start) || en.startsWith(start) ? 0 : 1) + (he.length + en.length) / 1000, food]);
  }
  return found.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

// Shows for a moment that a + button did its work
function flash(button) {
  button.classList.add('done');
  setTimeout(() => button.classList.remove('done'), 900);
}

function showAdd() {
  screen.innerHTML = `${topBar(mealSelect())}
    <div class="pad"><label class="search">${icon('search')}<input id="q" type="search" placeholder="${t('search')}" aria-label="${t('search')}" value="${safe(addState.q)}" autocomplete="off"></label>
    <div class="tiles"><button id="scan">${icon('scan')}${t('scan')}</button><button id="voice">${icon('mic')}${t('voice')}</button><button id="own">${icon('pencil')}${t('own')}</button></div></div>
    <div class="chips scroll">${chips('cat', [['history', t('history')], ['meals', t('meals')], ['favorites', t('favorites')], ['mine', t('mine')], ...Object.keys(CATEGORIES).map((c) => [c, CATEGORIES[c][lang]])], addState.cat)}</div>
    <div id="results"></div>`;
  const results = $('#results');

  const foodRow = (food) => {
    const first = food.preps[0];
    const methods = food.preps.map((p) => prepName(p.prep, food.cat)).filter(Boolean).slice(0, 4).join(', ');
    return `<button class="item" data-food="${safe(food.id)}"><span><b>${safe(foodName(food))}</b><small>${methods ? methods + (food.preps.length > 4 ? '…' : '') : `${kcalText(Math.round(first.n.kcal || 0))} · <bdi>100 ${t('g')}</bdi>`}</small></span>${icon('next')}</button>`;
  };
  const historyRow = (e, i) => `<div class="item two"><button data-again="${i}"><b>${safe(foodName(e))}</b><small>${kcalText(entryKcal(e))} · <bdi>${safe(entryText(e))}</bdi></small></button>
    <button class="round soft" data-quick="${i}" aria-label="${t('addSame')}: ${safe(foodName(e))}">${icon('plus')}</button></div>`;

  function list() {
    const q = addState.q.trim();
    const past = pastFoods();
    let html = '', logged = [], meals = [];
    if (q) {
      const wanted = words(q).filter((w) => w !== ',');
      logged = past.filter((e) => wanted.every((w) => words(e.he + ' ' + e.en).join(' ').includes(w))).slice(0, 5);
      const found = searchFoods(q).slice(0, 60);
      meals = myMeals.filter((m) => wanted.every((w) => words(m.name).join(' ').includes(w)));
      html = (meals.length ? `<section class="card"><h2>${t('meals')}</h2>${meals.map(mealRow).join('')}</section>` : '')
        + (logged.length ? `<section class="card"><h2>${t('historyTitle')}</h2>${logged.map(historyRow).join('')}</section>` : '')
        + (found.length ? `<section class="card">${found.map(foodRow).join('')}</section>` : logged.length || meals.length ? '' : `<p class="muted center">${t('nothing')}</p>`);
    } else if (addState.cat === 'meals') {
      meals = myMeals;
      html = meals.length ? `<section class="card">${meals.map(mealRow).join('')}</section>` : `<p class="muted center">${t('mealsEmpty')}</p>`;
    } else if (addState.cat === 'history') {
      logged = past.slice(0, 40);
      html = logged.length ? `<section class="card"><h2>${t('historyTitle')}</h2>${logged.map(historyRow).join('')}</section>` : `<p class="muted center">${t('historyEmpty')}</p>`;
    } else {
      const foods = addState.cat === 'favorites' ? favorites.map(findVersion).filter(Boolean).map((x) => x.food).filter((f, i, all) => all.indexOf(f) === i) : allFoods().filter((f) => f.cat === addState.cat);
      html = foods.length ? `<section class="card">${foods.map(foodRow).join('')}</section>` : `<p class="muted center">${t(addState.cat === 'favorites' ? 'favEmpty' : 'mineEmpty')}</p>`;
    }
    results.innerHTML = html;
    on('#results [data-food]', (b) => go('food', { food: allFoods().find((f) => f.id === b.dataset.food) }));
    on('#results [data-again]', (b) => go('food', { again: logged[b.dataset.again] }));
    on('#results [data-quick]', (b) => {
      const e = logged[b.dataset.quick];
      addEntries([{ ...e, meal: addState.meal }]);
      flash(b);
    });
    on('#results [data-editmeal]', (b) => go('meal', { edit: meals[b.dataset.editmeal] }));
    on('#results [data-addmeal]', (b) => { addMeal(meals[b.dataset.addmeal], addState.meal); flash(b); });
  }
  $('#q').oninput = () => { addState.q = $('#q').value; list(); };
  $('#meal').onchange = () => { addState.meal = $('#meal').value; };
  on('#scan', () => go('scan'));
  on('#voice', () => { voiceState = { text: '', rows: null, unknown: [] }; go('voice'); });
  on('#own', () => go('own', {}));
  on('[data-cat]', (b) => {
    addState.cat = b.dataset.cat;
    addState.q = $('#q').value = '';
    screen.querySelectorAll('[data-cat]').forEach((c) => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); });
    list();
  });
  list();
  const chosen = screen.querySelector('.chips .on');
  if (chosen) chosen.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// ---------- One food: cooking method, amount and unit ----------
const WITH_OIL = ['fried', 'breaded', 'bakedoil', 'boiledoil', 'cannedoil'];
const COOKED_FOODS = ['poultry', 'meat', 'fish', 'eggs', 'vegetables', 'grains', 'legumes'];

function usualUnit(food, version) {
  const names = ['יחידה בינונית', 'יחידה', 'פרוסה', 'פרוסה בינונית'];
  if (['oils', 'pantry'].includes(food.cat)) names.unshift('כף', 'כפית');
  if (food.cat === 'drinks') names.push('כוס', 'פחית');
  return names.map((name) => version.units.find((u) => u[0] === name)).find(Boolean) || null;
}

// data: { food } a new entry (it can come with a version and an amount in grams), { again } a new entry like an old one, { entry } edit an entry
function showFood(data) {
  if (!data.ready) {
    const old = data.entry || data.again;
    data.meal = data.entry ? old.meal : addState.meal;
    data.oil = 0;
    if (old) {
      const known = old.id && findVersion(old.id);
      const oldUnit = old.unit[1] === TEXT.grams[1] ? null : [...old.unit, old.grams / old.amount];
      data.food = known ? known.food : { id: null, he: old.he, en: old.en, cat: '', preps: [{ id: old.id, prep: 'plain', n: old.n || {}, units: oldUnit ? [oldUnit] : [] }] };
      data.version = known ? known.version : data.food.preps[0];
      data.unit = oldUnit && (data.version.units.find((u) => u[0] === oldUnit[0] && Math.abs(u[2] - oldUnit[2]) < 0.05) || oldUnit);
      data.amount = round(old.amount);
    } else {
      data.version = data.version || data.food.preps[0];
      const last = lastUsed(data.food);
      if (data.amount) {
        data.unit = null;
      } else if (last) {
        data.version = data.food.preps.find((p) => p.id === last.id);
        data.unit = data.version.units.find((u) => u[0] === last.unit[0]) || null;
        data.amount = round(data.unit ? last.amount : last.grams);
      } else {
        data.unit = usualUnit(data.food, data.version);
        data.amount = data.unit ? 1 : 100;
      }
    }
    data.ready = true;
  }
  const { food } = data;
  const version = data.version;
  const units = data.unit && !version.units.includes(data.unit) ? [...version.units, data.unit] : version.units;
  const isFavorite = food.preps.some((p) => favorites.includes(p.id));
  const cooked = food.preps.length > 1 && !['plain', 'toasted', 'dried', 'frozen', 'canned', 'cannedoil', 'pickled', 'smoked'].includes(version.prep);
  const mayAddOil = !data.entry && COOKED_FOODS.includes(food.cat) && !WITH_OIL.includes(version.prep) && version.prep !== 'plain';
  const source = !food.id ? '' : food.own ? t(food.id.startsWith('bc') ? 'srcOFF' : 'srcMine') : `${t(version.id[0] === 'u' ? 'srcUS' : 'srcIL')}: ${version.source}`;

  const health = healthCard(food, version);
  screen.innerHTML = `${topBar(safe(foodName(food)), food.id ? `<button class="round ${isFavorite ? 'starred' : ''}" id="star" aria-pressed="${isFavorite}" aria-label="${t('favorites')}">${icon('star')}</button>` : '')}
    <section class="card now"><div class="big"><b id="kcal"></b><span>kcal</span></div><div class="three" id="three"></div></section>
    ${food.preps.length > 1 ? `<section class="card"><h2>${t('prep')}</h2><div class="chips">${chips('prep', food.preps.map((p) => [p.id, prepName(p.prep, food.cat)]), version.id)}</div>
      ${cooked ? `<p class="hint">${t(['raw', 'dry'].includes(version.prep) ? 'weighRaw' : 'weighCooked')}</p>` : ''}</section>` : ''}
    <section class="card"><h2>${t('amount')}</h2>
      <div class="stepper"><button class="round soft" id="less" aria-label="${t('less')}">${icon('minus')}</button><input id="amount" type="number" inputmode="decimal" min="0" step="any" value="${data.amount}" aria-label="${t('amount')}"><button class="round soft" id="more" aria-label="${t('more')}">${icon('plus')}</button></div>
      <div class="chips">${chips('unit', [[-1, t('grams')], ...units.map((u, i) => [i, `${lang === 0 ? u[0] : u[1]} (${round(u[2])} ${t('g')})`])], data.unit ? units.indexOf(data.unit) : -1)}</div>
      ${data.unit ? '' : `<div class="chips light">${chips('quick', [50, 100, 150, 200].map((x) => [x, `${x} ${t('g')}`]), '')}</div>`}
      <label class="line2 picker">${t('pickGrams')}<select id="pick">${options([['', t('choose')], ...Array.from({ length: 200 }, (x, i) => [i + 1, `${i + 1} ${t('g')}`])], data.unit ? '' : data.amount)}</select></label></section>
    ${mayAddOil ? `<section class="card"><h2>${t('oil')}</h2><div class="chips">${chips('oil', [[0, t('oil0')], [1, t('oil1')], [2, t('oil2')]], data.oil)}</div></section>` : ''}
    <section class="card"><h2>${t('meal')}</h2><div class="chips">${chips('meal', MEALS.map((m) => [m, t(m)]), data.meal)}</div></section>
    ${health}
    <details class="card"><summary>${t('allValues')}</summary><div id="values"></div></details>
    ${source ? `<p class="muted pad">${t('source')}: ${safe(source)}${health ? `<br>${t('healthSources')}` : ''}</p>` : ''}
    ${data.entry ? `<div class="pad"><button class="textbutton danger" id="delete">${icon('trash')}${t('remove')}</button></div>` : ''}
    <div class="bottom"><button class="primary" id="save">${t(data.entry ? 'saveChanges' : 'addToDiary')}</button></div>`;

  const grams = () => (Number($('#amount').value) || 0) * (data.unit ? data.unit[2] : 1);
  function preview() {
    const value = (key) => (version.n[key] || 0) * grams() / 100;
    $('#kcal').textContent = Math.round(value('kcal'));
    $('#three').innerHTML = ['protein', 'carbs', 'fat'].map((key) => `<div><b>${Math.round(value(key) * 10) / 10}</b><span>${NUTRIENTS[key][lang]} (${t('g')})</span></div>`).join('');
    $('#values').innerHTML = Object.keys(NUTRIENTS).filter((key) => version.n[key] != null)
      .map((key) => `<div class="nrow"><div><span>${NUTRIENTS[key][lang]}</span><bdi dir="ltr">${round(value(key))} ${NUTRIENTS[key][2]}</bdi></div></div>`).join('');
    $('#save').disabled = grams() <= 0;
    const typed = data.unit ? '' : $('#amount').value;
    $('#pick').value = Number.isInteger(Number(typed)) && typed >= 1 && typed <= 200 ? Number(typed) : '';
  }
  const keep = () => { data.amount = Number($('#amount').value) || 0; };
  const redraw = () => { const y = scrollY; render(); scrollTo(0, y); };
  const step = (direction) => {
    const size = data.unit ? 0.5 : 1;
    $('#amount').value = Math.max(0, round((Number($('#amount').value) || 0) + direction * size));
    preview();
  };
  $('#amount').oninput = preview;
  $('#amount').onfocus = () => $('#amount').select();
  on('#less', () => step(-1));
  on('#more', () => step(1));
  on('[data-quick]', (b) => { $('#amount').value = b.dataset.quick; preview(); });
  on('#pick', (el) => {
    if (!el.value) return;
    data.amount = Number(el.value);
    data.unit = null;
    redraw();
  }, 'change');
  on('[data-unit]', (b) => {
    keep();
    const next = units[b.dataset.unit] || null;
    if (next !== data.unit) data.amount = next ? 1 : Math.round(grams()) || 100;
    data.unit = next;
    redraw();
  });
  on('[data-prep]', (b) => {
    keep();
    const next = food.preps.find((p) => p.id === b.dataset.prep);
    const same = data.unit && next.units.find((u) => u[0] === data.unit[0]);
    if (data.unit && !same) data.amount = Math.round(grams());
    data.unit = same || null;
    data.version = next;
    redraw();
  });
  on('[data-oil]', (b) => { keep(); data.oil = Number(b.dataset.oil); redraw(); });
  on('[data-meal]', (b) => { keep(); data.meal = b.dataset.meal; redraw(); });
  on('#star', () => {
    keep();
    const ids = food.preps.map((p) => p.id);
    favorites = isFavorite ? favorites.filter((id) => !ids.includes(id)) : [food.id, ...favorites];
    store('favorites', favorites);
    redraw();
  });
  on('#save', () => {
    if (grams() <= 0) return;
    const entry = makeEntry(food, version, Number($('#amount').value), data.unit, data.meal);
    if (data.entry) {
      if (!food.id) { delete entry.id; entry.n = version.n; }
      for (const key in data.entry) delete data.entry[key];
      Object.assign(data.entry, entry);
      saveDiary();
      toast(t('saved'));
    } else {
      const added = [entry];
      if (data.oil && mayAddOil) {
        const olive = VERSIONS.get('t4443');
        added.push(makeEntry(olive.food, olive.version, 1, olive.version.units.find((u) => u[0] === (data.oil === 1 ? 'כפית' : 'כף')), data.meal));
      }
      addState.meal = data.meal;
      addState.q = '';
      addEntries(added);
    }
    goBack();
  });
  on('#delete', () => {
    const list = diary[date], place = list.indexOf(data.entry);
    list.splice(place, 1);
    saveDiary();
    goBack();
    toast(`${t('removed')}: ${foodName(data.entry)}`, () => { list.splice(place, 0, data.entry); saveDiary(); render(); });
  });
  preview();
}

// ---------- Add by voice ----------
let voiceState = { text: '', rows: null, unknown: [] };
let recordingBlocked = false;

// Listens with the speech recognition of the phone. Returns a function that stops it
function listen(onText, onEnd) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { onEnd('', 'blocked'); return null; }
  const recognition = new Recognition();
  recognition.lang = lang === 0 ? 'he-IL' : 'en-US';
  recognition.interimResults = true;
  recognition.continuous = true;
  let heard = '', problem = '', quiet, finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(quiet);
    clearTimeout(silence);
    onEnd(heard, problem);
  };
  const stop = () => { try { recognition.stop(); } catch (error) { /* already stopped */ } setTimeout(finish, 1200); };
  const silence = setTimeout(() => { if (!heard) stop(); }, 9000);
  recognition.onresult = (event) => {
    heard = Array.from(event.results).map((r) => r[0].transcript.trim()).join(' ');
    onText(heard);
    clearTimeout(quiet);
    quiet = setTimeout(stop, 2500);
  };
  recognition.onerror = (event) => { problem = ['no-speech', 'aborted'].includes(event.error) ? '' : event.error === 'network' ? 'network' : 'blocked'; };
  recognition.onend = finish;
  try { recognition.start(); } catch (error) { problem = 'blocked'; finish(); return null; }
  return stop;
}

function showVoice() {
  const s = voiceState;
  screen.innerHTML = `${topBar(t('voiceTitle'))}
    <div class="talk"><button id="mic" aria-label="${t('tapToTalk')}">${icon('mic')}</button><p id="micText">${t('tapToTalk')}</p></div>
    <p class="note" id="message" hidden></p>
    <section class="card"><label for="said"><h2>${t('voiceText')}</h2></label><textarea id="said" rows="3" placeholder="${t('voiceExample')}">${safe(s.text)}</textarea>
      <button class="secondary" id="recognize">${t('recognize')}</button></section>
    <div id="found"></div>`;
  const message = (text) => { $('#message').textContent = text; $('#message').hidden = !text; };
  if (recordingBlocked) message(t('voiceBlocked'));

  let stop = null;
  leave = () => { if (stop) stop(); stop = null; };
  const isHere = () => $('#mic') !== null;
  on('#mic', () => {
    if (stop) { stop(); return; }
    if (recordingBlocked) { $('#said').focus(); return; }
    message('');
    $('#mic').classList.add('live');
    $('#micText').textContent = t('listening');
    stop = listen((text) => { if (isHere()) $('#said').value = text; }, (text, problem) => {
      stop = null;
      if (!isHere()) return;
      $('#mic').classList.remove('live');
      $('#micText').textContent = t('tapToTalk');
      if (text) { s.text = text; recognize(); return; }
      if (problem === 'blocked') recordingBlocked = true;
      message(t(problem ? 'voiceBlocked' : 'notHeard'));
    });
  });
  $('#said').oninput = () => { s.text = $('#said').value; };

  function recognize() {
    const result = understand(s.text, allNames());
    s.rows = result.items.map((item) => resolve(item, lastUsed));
    s.unknown = result.unknown;
    if (document.activeElement) document.activeElement.blur();
    found();
    $('#found').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  on('#recognize', recognize);

  const rowGrams = (r) => r.amount * (r.unit ? r.unit[2] : 1);
  const rowUnits = (r) => (r.unit && !r.version.units.includes(r.unit) ? [...r.version.units, r.unit] : r.version.units);
  function found() {
    if (!s.rows) return;
    $('#found').innerHTML = `${s.rows.length ? `<h2 class="pad">${t('foundFoods')}</h2>` : `<p class="muted center">${t('noneFound')}</p>`}
      ${s.rows.map((r, i) => `<section class="card row" data-row="${i}"><div class="cardhead">
        ${r.choices.length > 1 ? `<select data-choice aria-label="${t('name')}">${options(r.choices.map((f, k) => [k, foodName(f)]), r.choices.indexOf(r.food))}</select>` : `<h2>${safe(foodName(r.food))}</h2>`}
        <span class="muted" data-kcal></span><button class="round" data-remove aria-label="${t('remove')}">${icon('trash')}</button></div>
        <div class="fields"><input data-amount type="number" inputmode="decimal" min="0" step="any" value="${round(r.amount)}" aria-label="${t('amount')}">
          <select data-units aria-label="${t('unit')}">${options([[-1, t('grams')], ...rowUnits(r).map((u, k) => [k, `${lang === 0 ? u[0] : u[1]} (${round(u[2])} ${t('g')})`])], r.unit ? rowUnits(r).indexOf(r.unit) : -1)}</select>
          ${r.food.preps.length > 1 ? `<select data-prep class="${r.notes.includes('whichPrep') || r.notes.includes('noPrep') ? 'check' : ''}" aria-label="${t('prep')}">${options(r.food.preps.map((p) => [p.id, prepName(p.prep, r.food.cat)]), r.version.id)}</select>` : ''}</div>
        ${r.notes.map((n) => `<p class="hint">${t(n)}</p>`).join('')}</section>`).join('')}
      ${s.unknown.length ? `<p class="note">${t('notRecognized')}: ${safe(s.unknown.join(', '))}</p>` : ''}
      ${s.rows.length ? `<div class="pad"><label class="line2">${t('meal')} ${mealSelect()}</label></div><div class="bottom"><button class="primary" id="addAll">${t('addAll')} (${s.rows.length})</button></div>` : ''}`;
    screen.querySelectorAll('[data-row]').forEach((box) => {
      const r = s.rows[box.dataset.row];
      const get = (name) => box.querySelector(`[data-${name}]`);
      const kcal = () => { get('kcal').textContent = Math.round((r.version.n.kcal || 0) * rowGrams(r) / 100) + ' kcal'; };
      const done = (...notes) => { r.notes = r.notes.filter((n) => !notes.includes(n)); found(); };
      kcal();
      get('amount').oninput = () => { r.amount = Number(get('amount').value) || 0; kcal(); };
      get('units').onchange = () => { const next = rowUnits(r)[get('units').value] || null; r.amount = next ? 1 : Math.round(rowGrams(r)); r.unit = next; done('noUnit', 'otherUnit', 'noAmount'); };
      get('remove').onclick = () => { s.rows.splice(s.rows.indexOf(r), 1); found(); };
      if (get('prep')) get('prep').onchange = () => {
        const next = r.food.preps.find((p) => p.id === get('prep').value);
        const same = r.unit && next.units.find((u) => u[0] === r.unit[0]);
        if (r.unit && !same) { r.amount = Math.round(rowGrams(r)); r.unit = null; } else r.unit = same || null;
        r.version = next;
        done('whichPrep', 'noPrep', 'otherUnit');
      };
      if (get('choice')) get('choice').onchange = () => {
        const next = r.choices[get('choice').value];
        r.version = next.preps.find((p) => p.prep === r.version.prep) || next.preps[0];
        const same = r.unit && r.version.units.find((u) => u[0] === r.unit[0]);
        if (r.unit && !same) { r.amount = Math.round(rowGrams(r)); r.unit = null; } else r.unit = same || null;
        r.food = next;
        found();
      };
    });
    if ($('#meal')) $('#meal').onchange = () => { addState.meal = $('#meal').value; };
    on('#addAll', () => {
      const entries = s.rows.filter((r) => rowGrams(r) > 0).map((r) => makeEntry(r.food, r.version, r.amount, r.unit, addState.meal));
      if (!entries.length) return;
      addEntries(entries);
      voiceState = { text: '', rows: null, unknown: [] };
      goBack();
    });
  }
  found();
}

// ---------- My own foods ----------
function showOwnFood(data) {
  const old = data.edit || { n: {}, units: [] };
  const field = (key) => `<label class="field">${NUTRIENTS[key][lang]} (${NUTRIENTS[key][2]})<input id="n_${key}" type="number" inputmode="decimal" min="0" step="any" value="${old.n[key] ?? ''}"></label>`;
  const main = ['kcal', 'protein', 'carbs', 'fat'];
  screen.innerHTML = `${topBar(t(data.edit ? 'editOwn' : 'newOwn'))}
    <section class="card"><label class="field">${t('name')}<input id="name" value="${safe(old.he || old.en || '')}"></label>
      <label class="field">${t('unitG')}<input id="unitG" type="number" inputmode="decimal" min="0" step="any" value="${old.units && old.units[0] ? old.units[0].g : ''}"></label></section>
    <section class="card"><h2>${t('per100')}</h2><div class="grid">${main.map(field).join('')}</div>
      <details><summary>${t('moreValues')}</summary><div class="grid">${Object.keys(NUTRIENTS).filter((k) => !main.includes(k)).map(field).join('')}</div></details></section>
    ${data.edit ? `<div class="pad"><button class="textbutton danger" id="delete">${icon('trash')}${t('remove')}</button></div>` : ''}
    <div class="bottom"><button class="primary" id="save">${t('save')}</button></div>`;
  on('#save', () => {
    const name = $('#name').value.trim();
    const n = {};
    for (const key in NUTRIENTS) if ($('#n_' + key).value !== '') n[key] = Number($('#n_' + key).value);
    if (!name || n.kcal === undefined) { toast(t('needName')); return; }
    const g = Number($('#unitG').value);
    const food = { id: old.id || (data.code ? 'bc' + data.code : 'my' + Date.now()), he: name, en: name, n, units: g > 0 ? [{ he: 'יחידה', en: 'unit', g }] : [] };
    if (old.id && old.units[0] && g > 0) food.units = [{ ...old.units[0], g }];
    myFoods = data.edit ? myFoods.map((f) => (f.id === old.id ? food : f)) : [food, ...myFoods.filter((f) => f.id !== food.id)];
    saveFoods();
    if (data.edit) { toast(t('saved')); goBack(); } else swap('food', { food: ownAsFood(food) });
  });
  on('#delete', () => {
    const place = myFoods.findIndex((f) => f.id === old.id);
    myFoods.splice(place, 1);
    saveFoods();
    goBack();
    toast(`${t('removed')}: ${old.he || old.en}`, () => { myFoods.splice(place, 0, old); saveFoods(); render(); });
  });
}

function showMyFoods() {
  screen.innerHTML = `${topBar(t('mine'), `<button class="round" id="new" aria-label="${t('newOwn')}">${icon('plus')}</button>`)}
    ${myFoods.length ? `<section class="card">${myFoods.map((f, i) => `<button class="item" data-own="${i}"><span><b>${safe(foodName(f))}</b><small>${kcalText(Math.round(f.n.kcal || 0))} · <bdi>100 ${t('g')}</bdi></small></span>${icon('pencil')}</button>`).join('')}</section>` : `<p class="muted center">${t('mineEmpty')}</p>`}`;
  on('#new', () => go('own', {}));
  on('[data-own]', (b) => go('own', { edit: myFoods[b.dataset.own] }));
}

// ---------- Barcode ----------
// Open Food Facts field name and the factor that turns it into our unit
const OFF = {
  kcal: ['energy-kcal', 1], protein: ['proteins', 1], carbs: ['carbohydrates', 1], fat: ['fat', 1],
  fiber: ['fiber', 1], sugar: ['sugars', 1], satfat: ['saturated-fat', 1], cholesterol: ['cholesterol', 1000],
  sodium: ['sodium', 1000], calcium: ['calcium', 1000], iron: ['iron', 1000], magnesium: ['magnesium', 1000],
  phosphorus: ['phosphorus', 1000], potassium: ['potassium', 1000], zinc: ['zinc', 1000], copper: ['copper', 1000],
  selenium: ['selenium', 1000000], vitA: ['vitamin-a', 1000000], vitC: ['vitamin-c', 1000], vitD: ['vitamin-d', 1000000],
  vitE: ['vitamin-e', 1000], vitK: ['vitamin-k', 1000000], b1: ['vitamin-b1', 1000], b2: ['vitamin-b2', 1000],
  b3: ['vitamin-pp', 1000], b6: ['vitamin-b6', 1000], folate: ['vitamin-b9', 1000000], b12: ['vitamin-b12', 1000000],
  choline: ['choline', 1000]
};

// Returns the food, or null if the product is not in the database
async function findBarcode(code) {
  const saved = myFoods.find((f) => f.id === 'bc' + code);
  if (saved) return saved;
  const reply = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
  const data = await reply.json();
  if (data.status !== 1) return null;
  const p = data.product;
  const n = {};
  for (const key in OFF) {
    const value = p.nutriments && p.nutriments[OFF[key][0] + '_100g'];
    if (value != null && value !== '' && Number.isFinite(Number(value))) n[key] = Number(value) * OFF[key][1];
  }
  const g = Number(p.serving_quantity);
  const food = { id: 'bc' + code, he: p.product_name_he || p.product_name || code, en: p.product_name_en || p.product_name || code, n, units: g ? [{ he: 'מנה', en: 'serving', g }] : [] };
  myFoods = [food, ...myFoods.filter((f) => f.id !== food.id)];
  saveFoods();
  return food;
}

// The scanner file is big, so it is loaded only when it is needed
let scannerLoading = null;
function loadScanner() {
  return scannerLoading = scannerLoading || new Promise((done, failed) => {
    const script = document.createElement('script');
    script.src = 'zxing.min.js';
    script.onload = done;
    script.onerror = () => { scannerLoading = null; failed(new Error('scanner')); };
    document.head.append(script);
  });
}

function showScanner() {
  screen.innerHTML = `${topBar(t('scan'))}<div class="camera"><video id="video" playsinline muted></video><i></i></div>
    <p class="note" id="message" hidden></p>
    <section class="card"><label class="field">${t('code')}<input id="code" inputmode="numeric" autocomplete="off"></label><button class="secondary" id="find">${t('find')}</button></section>`;
  let reader = null, busy = false, here = true;
  const message = (html) => { $('#message').innerHTML = html; $('#message').hidden = !html; };
  leave = () => { here = false; if (reader) reader.reset(); };
  async function look(code) {
    if (busy || !code) return;
    busy = true;
    message(t('loading'));
    try {
      const food = await findBarcode(code);
      if (!here) return;
      if (food) { swap('food', { food: ownAsFood(food) }); return; }
      message(`${t('notFound')} (${safe(code)}) <button class="textbutton" id="byHand">${t('addIt')}</button>`);
      on('#byHand', () => swap('own', { code }));
    } catch (error) {
      if (here) message(t('noNet'));
    }
    setTimeout(() => { busy = false; }, 2500);
  }
  on('#find', () => look($('#code').value.trim()));
  loadScanner().then(() => {
    if (!here) return null;
    reader = new ZXing.BrowserMultiFormatReader();
    return reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, 'video', (result) => { if (result) look(result.getText()); });
  }).catch(() => { if (here) message(t('noCamera')); });
}

// ---------- Weight ----------
let weightView = null;
function weightList() { return Object.keys(weights).sort().map((day) => ({ day, kg: weights[day] })); }

function saveWeight(day, kg) {
  if (kg) weights[day] = kg; else delete weights[day];
  store('weights', weights);
  const list = weightList();
  if (list.length) { profile.weight = list[list.length - 1].kg; store('profile', profile); }
  shareWithReminders();
}

// kg per week over the last 3 weeks: the slope of the straight line that fits the weigh-ins best
function weightTrend() {
  const list = weightList().filter((w) => daysBetween(w.day, today()) <= 21);
  if (list.length < 4 || daysBetween(list[0].day, list[list.length - 1].day) < 13) return null;
  const x = list.map((w) => daysBetween(list[0].day, w.day)), y = list.map((w) => w.kg);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = mean(x), my = mean(y);
  const top = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0), bottom = x.reduce((s, v) => s + (v - mx) ** 2, 0);
  return top / bottom * 7;
}
// About 7700 kcal are in one kg of body weight.
// Returns 'ok', 'lowest' (do not eat less than now) or a new daily target
function suggestedKcal(trend) {
  const goal = targets();
  if (!goal) return null;
  const expected = { lose: -500, keep: 0, gain: 300 }[profile.goal] * 7 / 7700;
  let change = Math.round((expected - trend) * 7700 / 7 / 50) * 50;
  if (Math.abs(change) < 100) return 'ok';
  change = Math.max(-300, Math.min(300, change));
  const bmi = profile.weight / (profile.height / 100) ** 2;
  if (change < 0 && (bmi < 18.5 || goal.kcal <= lowestKcal())) return 'lowest';
  return Math.max(goal.kcal + change, change < 0 ? lowestKcal() : 0);
}

function weightChart(points) {
  const W = 340, H = 190, left = 34, right = 12, top = 14, bottom = 26;
  const kgs = points.map((p) => p.kg);
  const span = Math.max(1, Math.max(...kgs) - Math.min(...kgs));
  const stepSize = [0.5, 1, 2, 5, 10, 20, 50].find((s) => span / s <= 4) || 100;
  const low = Math.floor(Math.min(...kgs) / stepSize) * stepSize, high = Math.max(low + stepSize, Math.ceil(Math.max(...kgs) / stepSize) * stepSize);
  const days = Math.max(1, daysBetween(points[0].day, points[points.length - 1].day));
  const x = (p) => left + daysBetween(points[0].day, p.day) / days * (W - left - right);
  const y = (kg) => top + (high - kg) / (high - low) * (H - top - bottom);
  const lines = [];
  for (let v = low; v <= high + 0.001; v += stepSize) lines.push(v);
  const short = (day) => Number(day.slice(8)) + '.' + Number(day.slice(5, 7));
  return `<svg id="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('weight')}">
    ${lines.map((v) => `<line class="grid" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${round(v)}</text>`).join('')}
    <text x="${left}" y="${H - 6}">${short(points[0].day)}</text><text x="${W - right}" y="${H - 6}" text-anchor="end">${short(points[points.length - 1].day)}</text>
    <line id="cursor" class="cursor" y1="${top}" y2="${H - bottom}" x1="-9" x2="-9"/>
    <polyline points="${points.map((p) => `${x(p).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ')}"/>
    ${points.map((p) => `<circle cx="${x(p).toFixed(1)}" cy="${y(p.kg).toFixed(1)}" r="${points.length > 30 ? 2.5 : 4}"/>`).join('')}</svg>`;
}

function showWeight() {
  const list = weightList();
  const byWeek = {};
  for (const w of list) (byWeek[addDays(w.day, -new Date(w.day).getUTCDay())] ||= []).push(w.kg);
  const weekly = Object.keys(byWeek).map((day) => ({ day, kg: round(byWeek[day].reduce((a, b) => a + b, 0) / byWeek[day].length) }));
  const view = weightView || (weekly.length >= 3 ? 'weekly' : 'weighIns');
  const points = view === 'weekly' ? weekly : list;
  const trend = weightTrend();
  const goal = targets();
  const suggestion = trend === null ? null : suggestedKcal(trend);
  screen.innerHTML = `<header class="hero small"><h1>${t('weightTab')}</h1></header>
    <section class="card"><h2>${t('logWeight')}</h2><div class="fields"><input id="kg" type="number" inputmode="decimal" min="0" step="any" placeholder="${t('kg')}" value="${weights[today()] || ''}" aria-label="${t('weight')}"><input id="weighDay" type="date" value="${today()}" max="${today()}" aria-label="${t('day')}"><button class="primary" id="saveKg">${t('save')}</button></div></section>
    <section class="card"><div class="chips">${chips('view', [['weekly', t('weekly')], ['weighIns', t('weighIns')]], view)}</div>
      ${points.length > 1 ? `<p class="readout" id="readout" dir="auto"></p>${weightChart(points)}` : `<p class="muted center">${t('noWeights')}</p>`}</section>
    <section class="card"><h2>${t('trend')}</h2>${trend === null ? `<p class="muted">${t('needTwoWeeks')}</p>` : `<p class="big"><b dir="ltr">${trend > 0 ? '+' : ''}${round(trend)}</b><span>${t('perWeek')}</span></p>
      ${goal ? suggestion === 'ok' ? `<p>${t('onTrack')}</p>` : suggestion === 'lowest' ? `<p class="note warn">${t('noLower')}</p>` : `<p>${t('suggest')}: <b>${kcalText(suggestion)}</b></p><p class="muted">${t('suggestNote')}</p><button class="secondary" id="useIt">${t('useIt')}</button>` : ''}`}</section>
    ${list.length ? `<section class="card">${[...list].reverse().slice(0, 60).map((w) => `<div class="item two"><span><b dir="ltr">${w.kg}</b> ${t('kg')}<small>${dayName(w.day)}</small></span><button class="round" data-remove="${w.day}" aria-label="${t('remove')}">${icon('trash')}</button></div>`).join('')}</section>` : ''}`;
  on('#saveKg', () => {
    const kg = round(Number($('#kg').value));
    if (!(kg > 20 && kg < 400) || !$('#weighDay').value) return;
    saveWeight($('#weighDay').value, kg);
    toast(t('saved'));
    render();
  });
  $('#weighDay').onchange = () => { $('#kg').value = weights[$('#weighDay').value] || ''; };
  on('[data-view]', (b) => { weightView = b.dataset.view; render(); });
  on('#useIt', () => { profile.myKcal = suggestion; store('profile', profile); shareWithReminders(); toast(t('saved')); render(); });
  on('[data-remove]', (b) => {
    const day = b.dataset.remove, kg = weights[day];
    saveWeight(day, null);
    render();
    toast(`${t('removed')}: ${kg} ${t('kg')}`, () => { saveWeight(day, kg); render(); });
  });
  if (points.length > 1) {
    // Touching the chart shows the nearest point
    const chart = $('#chart'), dots = [...chart.querySelectorAll('circle')];
    const show = (i) => {
      $('#readout').innerHTML = `<b>${points[i].kg} ${t('kg')}</b> <span class="muted">${dayName(points[i].day)}</span>`;
      const x = dots[i].getAttribute('cx');
      $('#cursor').setAttribute('x1', x);
      $('#cursor').setAttribute('x2', x);
      dots.forEach((d, k) => d.classList.toggle('chosen', k === i));
    };
    const move = (event) => {
      const box = chart.getBoundingClientRect();
      const at = (event.clientX - box.left) / box.width * 340;
      let nearest = 0;
      dots.forEach((d, k) => { if (Math.abs(d.getAttribute('cx') - at) < Math.abs(dots[nearest].getAttribute('cx') - at)) nearest = k; });
      show(nearest);
    };
    chart.onpointerdown = move;
    chart.onpointermove = move;
    show(points.length - 1);
  }
}

// ---------- Profile ----------
function showProfile() {
  const p = profile;
  const pick = (id, list) => `<div class="chips">${chips(id, list.map((x) => [x, t(x)]), p[id])}</div>`;
  const number = (id) => `<label class="field">${t(id)}<input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${p[id] || ''}"></label>`;
  const goal = targets();
  screen.innerHTML = `<header class="hero small"><h1>${t('profile')}</h1></header>
    <section class="card"><h2>${t('about')}</h2><p class="label">${t('sex')}</p>${pick('sex', ['male', 'female'])}<div class="grid">${number('age')}${number('height')}${number('weight')}${number('goalWeight')}</div>
      <p class="label">${t('activity')}</p>${pick('activity', ['act1', 'act2', 'act3', 'act4'])}</section>
    <section class="card"><h2>${t('goal')}</h2>${pick('goal', ['lose', 'keep', 'gain'])}
      <p class="label">${t('proteinBase')}</p>${pick('proteinBase', ['current', 'goalW'])}${number('myKcal')}</section>
    <div id="targets"></div>
    <section class="card"><button class="item" id="toReminders"><span><b>${t('reminders')}</b><small>${t('remindersNote')}</small></span>${icon('next')}</button>
      <button class="item" id="toMine"><span><b>${t('mine')}</b><small>${myFoods.length}</small></span>${icon('next')}</button></section>
    <section class="card"><h2>${t('backup')}</h2><p class="muted">${t('backupNote')}${load('backupDay', null) ? `. ${t('lastBackup')}: ${dayName(load('backupDay', null))}` : ''}</p><div class="fields"><button class="secondary" id="export">${t('exportIt')}</button><label class="secondary file">${t('importIt')}<input id="import" type="file" accept="application/json,.json"></label></div></section>
    <section class="card"><h2>${t('language')}</h2><div class="chips">${chips('lang', [[0, 'עברית'], [1, 'English']], lang)}</div></section>`;

  function showTargets() {
    const now = targets();
    $('#targets').innerHTML = now ? `${lowWarning()}<details class="card" ${$('#targets details[open]') ? 'open' : ''}><summary>${t('targets')}: ${kcalText(now.kcal)}, ${NUTRIENTS.protein[lang]} ${now.protein} ${t('g')}</summary>
      ${Object.keys(NUTRIENTS).filter((key) => now[key]).map((key) => `<div class="nrow"><div><span>${NUTRIENTS[key][lang]}</span><bdi dir="ltr">${now[key]} ${NUTRIENTS[key][2]}</bdi></div></div>`).join('')}</details>` : `<p class="note">${t('fillProfile')}</p>`;
  }
  const save = () => { store('profile', profile); shareWithReminders(); showTargets(); };
  for (const id of ['sex', 'activity', 'goal', 'proteinBase']) {
    on(`[data-${id.toLowerCase()}]`, (b) => {
      profile[id] = b.getAttribute('data-' + id.toLowerCase());
      b.parentElement.querySelectorAll('.chip').forEach((c) => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); });
      save();
    });
  }
  for (const id of ['age', 'height', 'weight', 'goalWeight', 'myKcal']) {
    $('#' + id).oninput = () => { profile[id] = Number($('#' + id).value) || ''; save(); };
  }
  $('#weight').onchange = () => { if (profile.weight > 20) saveWeight(today(), round(profile.weight)); };
  showTargets();
  on('#toReminders', () => go('reminders'));
  on('#toMine', () => go('myFoods'));
  on('[data-lang]', (b) => { lang = Number(b.dataset.lang); store('lang', lang); shareWithReminders(); render(); });
  on('#export', exportBackup);
  $('#import').onchange = () => { if ($('#import').files[0]) importBackup($('#import').files[0]); };
}

// ---------- Backup ----------
// Once a month the diary offers to save a backup
function backupDue() {
  const first = Object.keys(diary).filter((day) => diary[day].length).sort()[0];
  if (!first) return false;
  return daysBetween(load('backupDay', first), today()) >= 30 && daysBetween(load('backupLater', '2000-01-01'), today()) >= 7;
}
function backupBanner() {
  if (!backupDue()) return '';
  return `<div class="note bell" id="backupNote">${icon('alert')}<div><b>${t('backupDue')}</b><p>${t('backupWhy')}</p>
    <div class="fields"><button class="primary" id="backupNow">${t('exportIt')}</button><button class="secondary" id="backupLater">${t('later')}</button></div></div></div>`;
}
function backupSaved() { store('backupDay', today()); render(); }

async function exportBackup() {
  const data = JSON.stringify({ app: 'nutrition', version: 3, date: today(), diary, myFoods, favorites, profile, weights, rules, remindHour, lang, myMeals, supplements });
  const file = new File([data], `nutrition-${today()}.json`, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); backupSaved(); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  backupSaved();
}

// Keeps only what this app knows, so a broken file cannot break the app
function cleanBackup(raw) {
  if (!raw || raw.app !== 'nutrition' || typeof raw.diary !== 'object') return null;
  const isDay = (day) => /^\d{4}-\d\d-\d\d$/.test(day);
  const text = (v) => String(v ?? '').slice(0, 200);
  const number = (v) => (v !== null && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : undefined);
  const array = (v) => (Array.isArray(v) ? v : []);
  const values = (n) => {
    const clean = {};
    for (const key in NUTRIENTS) { const v = number((n || {})[key]); if (v !== undefined) clean[key] = v; }
    return clean;
  };
  const goodEntry = (e) => e && number(e.grams) > 0 && number(e.amount) > 0;
  const cleanEntry = (e) => {
    const entry = { he: text(e.he), en: text(e.en), grams: number(e.grams), amount: number(e.amount), unit: [text(array(e.unit)[0]), text(array(e.unit)[1])] };
    if (e.id) entry.id = text(e.id);
    if (e.n) entry.n = values(e.n);
    return entry;
  };
  const result = { diary: {}, myFoods: [], favorites: array(raw.favorites).map(text), profile: {}, weights: {}, rules: [], myMeals: [], supplements: [] };
  for (const day of Object.keys(raw.diary || {}).filter(isDay)) {
    result.diary[day] = array(raw.diary[day]).filter((e) => goodEntry(e) && SECTIONS.includes(e.meal)).map((e) => ({ ...cleanEntry(e), meal: e.meal }));
  }
  result.myMeals = array(raw.myMeals).filter((m) => m && m.id && m.name).map((m) => ({ id: text(m.id), name: text(m.name), items: array(m.items).filter(goodEntry).map(cleanEntry) })).filter((m) => m.items.length);
  result.supplements = array(raw.supplements).filter((s) => s && s.id && Object.keys(values(s.n)).length).map((s) => ({
    id: text(s.id), name: text(s.name), unit: [text(array(s.unit)[0]), text(array(s.unit)[1])], n: values(s.n), iu: array(s.iu).filter((key) => Object.hasOwn(IU, key))
  }));
  result.backupDay = isDay(raw.date) ? raw.date : today();
  result.myFoods = array(raw.myFoods).filter((f) => f && f.id && (f.he || f.en)).map((f) => ({
    id: text(f.id), he: text(f.he || f.en), en: text(f.en || f.he), n: values(f.n),
    units: array(f.units).filter((u) => u && number(u.g) > 0).map((u) => ({ he: text(u.he), en: text(u.en), g: number(u.g) }))
  }));
  const p = raw.profile || {};
  const allowed = { sex: ['male', 'female'], activity: ['act1', 'act2', 'act3', 'act4'], goal: ['lose', 'keep', 'gain'], proteinBase: ['current', 'goalW'] };
  for (const key in allowed) if (allowed[key].includes(p[key])) result.profile[key] = p[key];
  for (const key of ['age', 'height', 'weight', 'goalWeight', 'myKcal']) result.profile[key] = number(p[key]) || '';
  for (const day of Object.keys(raw.weights || {}).filter(isDay)) if (number(raw.weights[day]) > 0) result.weights[day] = number(raw.weights[day]);
  result.rules = array(raw.rules).filter((r) => r && Object.hasOwn(NUTRIENTS, r.key) && number(r.percent) > 0).map((r) => ({ key: r.key, percent: number(r.percent) }));
  result.remindHour = Math.max(12, Math.min(23, Math.round(number(raw.remindHour) ?? 20)));
  return result;
}

async function importBackup(file) {
  let data = null;
  try { data = cleanBackup(JSON.parse(await file.text())); } catch (error) { /* not a JSON file */ }
  if (!data) { toast(t('importBad')); return; }
  if (!confirm(t('importAsk'))) return;
  ({ diary, myFoods, favorites, weights, rules, remindHour, myMeals, supplements } = data);
  profile = { ...DEFAULT_PROFILE, ...data.profile };
  store('profile', profile);
  store('favorites', favorites);
  store('weights', weights);
  store('rules', rules);
  store('remindHour', remindHour);
  store('myMeals', myMeals);
  store('supplements', supplements);
  store('backupDay', data.backupDay);
  saveFoods();
  saveDiary();
  render();
  toast(t('importDone'));
}

// ---------- Start ----------
const DEFAULT_PROFILE = { sex: 'male', activity: 'act1', goal: 'keep', proteinBase: 'current' };
profile = { ...DEFAULT_PROFILE, ...profile };
favorites = favorites.map((id) => (id === 't944' ? 't943' : id));   // this version of turkey breast was replaced

const SCREENS = {
  diary: showDiary, nutrients: showNutrients, ideas: showIdeas, add: showAdd, food: showFood, voice: showVoice, own: showOwnFood,
  myFoods: showMyFoods, scan: showScanner, weight: showWeight, profile: showProfile, reminders: showReminders,
  meal: showMeal, supplements: showSupplements, supplement: showSupplement
};

// After midnight the open app moves to the new day
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || today() === openedOn) return;
  if (date === openedOn) date = today();
  openedOn = today();
  if (TABS.includes(stack[stack.length - 1].name)) render();
});

window.history.replaceState({ depth: 0 }, '');
render();
shareWithReminders();
