// Text in both languages: [Hebrew, English]
const TEXT = {
  diary: ['יומן', 'Diary'], add: ['הוספה', 'Add'], profile: ['פרופיל', 'Profile'],
  breakfast: ['ארוחת בוקר', 'Breakfast'], lunch: ['צהריים', 'Lunch'],
  dinner: ['ערב', 'Dinner'], snack: ['נשנוש', 'Snack'],
  search: ['חיפוש מזון', 'Search food'], amount: ['כמות', 'Amount'], unit: ['יחידה', 'Unit'],
  grams: ['גרם', 'grams'], meal: ['ארוחה', 'Meal'], save: ['שמור', 'Save'],
  cancel: ['ביטול', 'Cancel'], remove: ['הסר', 'Remove'], own: ['הוסף מזון משלי', 'Add my own food'],
  scan: ['סרוק ברקוד', 'Scan barcode'], code: ['או הקלד מספר ברקוד', 'Or type the barcode number'],
  find: ['חפש', 'Find'], notFound: ['המוצר לא נמצא', 'Product not found'],
  noNet: ['אין חיבור למאגר', 'Could not reach the database'],
  noCamera: ['אין גישה למצלמה', 'Camera is not available'],
  sex: ['מין', 'Sex'], male: ['זכר', 'Male'], female: ['נקבה', 'Female'],
  age: ['גיל', 'Age'], height: ['גובה (ס"מ)', 'Height (cm)'], weight: ['משקל (ק"ג)', 'Weight (kg)'],
  activity: ['רמת פעילות', 'Activity level'],
  act1: ['יושבני', 'Sedentary'], act2: ['קלה', 'Light'], act3: ['בינונית', 'Moderate'], act4: ['גבוהה', 'High'],
  goal: ['מטרה', 'Goal'], lose: ['ירידה', 'Lose'], keep: ['שמירה', 'Maintain'], gain: ['עלייה', 'Gain'],
  myKcal: ['קלוריות ביום (ריק = חישוב אוטומטי)', 'Daily calories (empty = automatic)'],
  targets: ['יעדים יומיים', 'Daily targets'], name: ['שם', 'Name'],
  per100: ['ערכים ל-100 גרם', 'Values per 100 g'], unitG: ['משקל יחידה אחת בגרם', 'Grams in one unit'],
  fav: ['מועדפים', 'Favorites'], recent: ['אחרונים', 'Recent'], all: ['כל המזונות', 'All foods'],
  fillProfile: ['מלא פרופיל כדי לקבל יעדים', 'Fill in your profile to get targets'],
  missing: ['חסר מידע על חלק מהמזונות', 'Some foods have no data for this']
};

// key: [Hebrew, English, unit]
const NUTRIENTS = {
  kcal: ['קלוריות', 'Calories', 'kcal'], protein: ['חלבון', 'Protein', 'g'],
  carbs: ['פחמימות', 'Carbs', 'g'], fat: ['שומן', 'Fat', 'g'], fiber: ['סיבים', 'Fiber', 'g'],
  sugar: ['סוכרים', 'Sugars', 'g'], satfat: ['שומן רווי', 'Saturated fat', 'g'],
  cholesterol: ['כולסטרול', 'Cholesterol', 'mg'], sodium: ['נתרן', 'Sodium', 'mg'],
  calcium: ['סידן', 'Calcium', 'mg'], iron: ['ברזל', 'Iron', 'mg'], magnesium: ['מגנזיום', 'Magnesium', 'mg'],
  phosphorus: ['זרחן', 'Phosphorus', 'mg'], potassium: ['אשלגן', 'Potassium', 'mg'], zinc: ['אבץ', 'Zinc', 'mg'],
  copper: ['נחושת', 'Copper', 'mg'], selenium: ['סלניום', 'Selenium', 'mcg'],
  vitA: ['ויטמין A', 'Vitamin A', 'mcg'], vitC: ['ויטמין C', 'Vitamin C', 'mg'], vitD: ['ויטמין D', 'Vitamin D', 'mcg'],
  vitE: ['ויטמין E', 'Vitamin E', 'mg'], vitK: ['ויטמין K', 'Vitamin K', 'mcg'],
  b1: ['ויטמין B1', 'Vitamin B1', 'mg'], b2: ['ויטמין B2', 'Vitamin B2', 'mg'], b3: ['ניאצין B3', 'Niacin B3', 'mg'],
  b6: ['ויטמין B6', 'Vitamin B6', 'mg'], folate: ['חומצה פולית', 'Folate', 'mcg'],
  b12: ['ויטמין B12', 'Vitamin B12', 'mcg'], choline: ['כולין', 'Choline', 'mg']
};
const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];

// Everything the user saves stays on the phone
function load(key, empty) { return JSON.parse(localStorage.getItem(key)) || empty; }
function store(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

let lang = load('lang', 0);               // 0 = Hebrew, 1 = English
let tab = 'diary';
let diary = load('diary', {});            // date -> list of entries
let myFoods = load('myFoods', []);
let favorites = load('favorites', []);
let recent = load('recent', []);
let profile = load('profile', {});

const $ = (selector) => document.querySelector(selector);
const screen = $('#screen');
const t = (key) => TEXT[key][lang];
const allFoods = () => myFoods.concat(FOODS);
const foodName = (food) => (lang === 0 ? food.he : food.en) || food.he || food.en;
const round = (x) => Math.round(x * 100) / 100;
// Stops text from a barcode database or the user being read as HTML
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// Daily targets: calories by the Mifflin-St Jeor formula, protein 1.6 g per kg
function targets() {
  const p = profile;
  if (!p.weight || !p.height || !p.age) return null;
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const factor = { act1: 1.2, act2: 1.375, act3: 1.55, act4: 1.725 }[p.activity];
  const change = { lose: -500, keep: 0, gain: 300 }[p.goal];
  const kcal = Math.round(p.myKcal || bmr * factor + change);
  const protein = Math.round(1.6 * p.weight);
  const fat = Math.round(kcal * 0.3 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs, ...recommendedFor(p.sex, p.age) };
}

function totals() {
  const sum = {}, missing = {};
  for (const entry of diary[$('#date').value] || []) {
    for (const key in NUTRIENTS) {
      if (entry.n[key] == null) missing[key] = true;
      else sum[key] = (sum[key] || 0) + entry.n[key] * entry.grams / 100;
    }
  }
  return { sum, missing };
}

function showDiary() {
  const goal = targets();
  const { sum, missing } = totals();
  const list = diary[$('#date').value] || [];
  let html = goal ? '' : `<p>${t('fillProfile')}</p>`;
  for (const meal of MEALS) {
    html += `<div class="card"><b>${t(meal)}</b>`;
    list.forEach((e, i) => {
      if (e.meal !== meal) return;
      html += `<div class="row"><span>${safe(foodName(e))}<br><span class="small">${e.amount} × ${safe(e.unit[lang])} · ${Math.round((e.n.kcal || 0) * e.grams / 100)} kcal</span></span>
        <button data-remove="${i}">${t('remove')}</button></div>`;
    });
    html += '</div>';
  }
  html += '<div class="card">';
  for (const key in NUTRIENTS) {
    const [he, en, unit] = NUTRIENTS[key];
    const have = sum[key] || 0;
    const want = goal && goal[key];
    const percent = want ? Math.min(100, have / want * 100) : 0;
    html += `<div class="row"><span>${lang === 0 ? he : en}${missing[key] ? ' *' : ''}</span>
      <span dir="ltr">${round(have)}${want ? ' / ' + want : ''} ${unit}</span></div>
      <div class="bar"><div class="${want && have > want ? 'over' : ''}" style="width:${percent}%"></div></div>`;
  }
  html += `<p class="small">* ${t('missing')}</p></div>`;
  screen.innerHTML = html;
  screen.querySelectorAll('[data-remove]').forEach((b) => b.onclick = () => {
    list.splice(b.dataset.remove, 1);
    store('diary', diary);
    showDiary();
  });
}

function showAdd() {
  screen.innerHTML = `<input id="q" placeholder="${t('search')}">
    <p class="row"><button id="scan">${t('scan')}</button><button id="own">${t('own')}</button></p>
    <div id="results"></div>`;
  const results = $('#results');
  function search() {
    const q = $('#q').value.trim().toLowerCase();
    const foods = allFoods();
    const byId = (ids) => ids.map((id) => foods.find((f) => f.id === id)).filter(Boolean);
    const groups = q
      ? [['all', foods.filter((f) => ((f.he || '') + ' ' + (f.en || '')).toLowerCase().includes(q))]]
      : [['fav', byId(favorites)], ['recent', byId(recent)], ['all', foods]];
    results.innerHTML = groups.filter((g) => g[1].length).map(([title, items]) =>
      `<div class="card"><b>${t(title)}</b>` + items.map((f) =>
        `<div class="row"><span data-pick="${safe(f.id)}">${safe(foodName(f))}</span>
         <button data-star="${safe(f.id)}">${favorites.includes(f.id) ? '★' : '☆'}</button></div>`).join('') + '</div>').join('');
    results.querySelectorAll('[data-pick]').forEach((el) => el.onclick = () => showFood(foods.find((f) => f.id === el.dataset.pick)));
    results.querySelectorAll('[data-star]').forEach((el) => el.onclick = () => {
      const id = el.dataset.star;
      favorites = favorites.includes(id) ? favorites.filter((x) => x !== id) : [id, ...favorites];
      store('favorites', favorites);
      search();
    });
  }
  $('#q').oninput = search;
  $('#scan').onclick = showScanner;
  $('#own').onclick = showOwnFood;
  search();
}

// Choose amount and unit for one food
function showFood(food) {
  const units = [{ he: TEXT.grams[0], en: TEXT.grams[1], g: 1 }, ...(food.units || [])];
  screen.innerHTML = `<h3>${safe(foodName(food))}</h3>
    <label>${t('unit')}<select id="unit">${units.map((u, i) => `<option value="${i}">${safe(lang === 0 ? u.he : u.en)}${i ? ' (' + u.g + ' g)' : ''}</option>`).join('')}</select></label>
    <label>${t('amount')}<input id="amount" type="number" inputmode="decimal" value="100"></label>
    <label>${t('meal')}<select id="meal">${MEALS.map((m) => `<option value="${m}">${t(m)}</option>`).join('')}</select></label>
    <div id="preview" class="card"></div>
    <p class="row"><button id="save">${t('save')}</button><button id="cancel">${t('cancel')}</button></p>`;
  const grams = () => (Number($('#amount').value) || 0) * units[$('#unit').value].g;
  function preview() {
    $('#preview').innerHTML = Object.entries(NUTRIENTS).filter(([key]) => food.n[key] != null)
      .map(([key, [he, en, unit]]) => `<div class="row"><span>${lang === 0 ? he : en}</span><span dir="ltr">${round(food.n[key] * grams() / 100)} ${unit}</span></div>`).join('');
  }
  $('#unit').onchange = () => { $('#amount').value = $('#unit').value === '0' ? 100 : 1; preview(); };
  $('#amount').oninput = preview;
  $('#cancel').onclick = showAdd;
  $('#save').onclick = () => {
    if (grams() <= 0) return;
    const u = units[$('#unit').value];
    const date = $('#date').value;
    diary[date] = diary[date] || [];
    diary[date].push({ he: food.he, en: food.en, n: food.n, grams: grams(), amount: Number($('#amount').value), unit: [u.he, u.en], meal: $('#meal').value });
    recent = [food.id, ...recent.filter((x) => x !== food.id)].slice(0, 10);
    store('diary', diary);
    store('recent', recent);
    open('diary');
  };
  preview();
}

function showOwnFood() {
  screen.innerHTML = `<label>${t('name')}<input id="name"></label>
    <label>${t('unitG')}<input id="unitG" type="number" inputmode="decimal"></label>
    <b>${t('per100')}</b>
    ${Object.entries(NUTRIENTS).map(([key, [he, en, unit]]) => `<label>${lang === 0 ? he : en} (${unit})<input id="n_${key}" type="number" inputmode="decimal"></label>`).join('')}
    <p class="row"><button id="save">${t('save')}</button><button id="cancel">${t('cancel')}</button></p>`;
  $('#cancel').onclick = showAdd;
  $('#save').onclick = () => {
    const name = $('#name').value.trim();
    if (!name) return;
    const n = {};
    for (const key in NUTRIENTS) if ($('#n_' + key).value !== '') n[key] = Number($('#n_' + key).value);
    const g = Number($('#unitG').value);
    myFoods.unshift({ id: 'my' + Date.now(), he: name, en: name, n, units: g ? [{ he: 'יחידה', en: 'unit', g }] : [] });
    store('myFoods', myFoods);
    showAdd();
  };
}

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

async function findBarcode(code) {
  const message = $('#message');
  try {
    const reply = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
    const data = await reply.json();
    if (data.status !== 1) { message.textContent = t('notFound'); return; }
    const p = data.product;
    const n = {};
    for (const key in OFF) {
      const value = p.nutriments && p.nutriments[OFF[key][0] + '_100g'];
      if (value != null && value !== '') n[key] = Number(value) * OFF[key][1];
    }
    const g = Number(p.serving_quantity);
    const food = { id: 'bc' + code, he: p.product_name_he || p.product_name || code, en: p.product_name_en || p.product_name || code, n, units: g ? [{ he: 'מנה', en: 'serving', g }] : [] };
    myFoods = [food, ...myFoods.filter((f) => f.id !== food.id)];
    store('myFoods', myFoods);
    stopCamera();
    showFood(food);
  } catch (error) {
    message.textContent = t('noNet');
  }
}

let reader = null;
function stopCamera() { if (reader) reader.reset(); reader = null; }

function showScanner() {
  screen.innerHTML = `<video id="video" playsinline muted></video><p id="message"></p>
    <label>${t('code')}<input id="code" inputmode="numeric"></label>
    <p class="row"><button id="find">${t('find')}</button><button id="cancel">${t('cancel')}</button></p>`;
  $('#find').onclick = () => findBarcode($('#code').value.trim());
  $('#cancel').onclick = () => { stopCamera(); showAdd(); };
  reader = new ZXing.BrowserMultiFormatReader();
  let found = false;
  reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, 'video', (result) => {
    if (result && !found) { found = true; findBarcode(result.getText()).then(() => { found = false; }); }
  }).catch(() => { const m = $('#message'); if (m) m.textContent = t('noCamera'); });
}

function showProfile() {
  const p = profile;
  const select = (id, options) => `<select id="${id}">${options.map((o) => `<option value="${o}" ${p[id] === o ? 'selected' : ''}>${t(o)}</option>`).join('')}</select>`;
  const number = (id) => `<input id="${id}" type="number" inputmode="decimal" value="${p[id] || ''}">`;
  const goal = targets();
  screen.innerHTML = `<label>${t('sex')}${select('sex', ['male', 'female'])}</label>
    <label>${t('age')}${number('age')}</label>
    <label>${t('height')}${number('height')}</label>
    <label>${t('weight')}${number('weight')}</label>
    <label>${t('activity')}${select('activity', ['act1', 'act2', 'act3', 'act4'])}</label>
    <label>${t('goal')}${select('goal', ['keep', 'lose', 'gain'])}</label>
    <label>${t('myKcal')}${number('myKcal')}</label>
    <button id="save">${t('save')}</button>
    ${goal ? `<div class="card"><b>${t('targets')}</b>` + Object.entries(goal).map(([key, value]) =>
      `<div class="row"><span>${NUTRIENTS[key][lang]}</span><span dir="ltr">${value} ${NUTRIENTS[key][2]}</span></div>`).join('') + '</div>' : ''}`;
  $('#save').onclick = () => {
    for (const id of ['sex', 'activity', 'goal']) profile[id] = $('#' + id).value;
    for (const id of ['age', 'height', 'weight', 'myKcal']) profile[id] = Number($('#' + id).value) || '';
    store('profile', profile);
    showProfile();
  };
}

function open(name) {
  stopCamera();
  tab = name;
  document.documentElement.lang = lang === 0 ? 'he' : 'en';
  document.documentElement.dir = lang === 0 ? 'rtl' : 'ltr';
  $('#lang').textContent = lang === 0 ? 'English' : 'עברית';
  document.querySelectorAll('nav button').forEach((b) => {
    b.textContent = t(b.dataset.tab);
    b.classList.toggle('active', b.dataset.tab === name);
  });
  ({ diary: showDiary, add: showAdd, profile: showProfile })[name]();
}

document.querySelectorAll('nav button').forEach((b) => b.onclick = () => open(b.dataset.tab));
$('#lang').onclick = () => { lang = 1 - lang; store('lang', lang); open(tab); };
$('#date').value = today();
$('#date').onchange = () => open('diary');
open('diary');
