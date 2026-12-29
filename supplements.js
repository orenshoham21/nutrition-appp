// Supplements: the user enters each one once (what is in one capsule), then logs it with one tap.
// supplements: [{ id, name, unit: [Hebrew, English], n: { vitD: 25 }, iu: ['vitD'] }]
//   name can be empty: then the names of the nutrients are shown, in the language of the app
//   n = the amounts in ONE unit, iu = the amounts that were typed in IU (international units)

const SUPP_UNITS = [['כמוסה', 'capsule'], ['טבליה', 'tablet'], ['טיפה', 'drop'], ['כפית', 'teaspoon'], ['שקיק', 'sachet']];
const SUPP_KEYS = [...GROUPS.vitamins, ...GROUPS.minerals.filter((key) => key !== 'sodium')];
// mcg in one IU: vitamin D, and vitamin A in supplements (NIH Office of Dietary Supplements)
const IU = { vitD: 0.025, vitA: 0.3 };

const PURE_KEYS = ['magnesium', 'calcium', 'iron', 'zinc'];           // their labels often show the weight of the whole compound

const suppName = (s, language = lang) => s.name || Object.keys(s.n).map((key) => NUTRIENTS[key][language]).join(', ');
function saveSupplements() { store('supplements', supplements); }
const suppText = (s) => Object.keys(s.n).map((key) => `${NUTRIENTS[key][lang]} <bdi dir="ltr">${s.iu.includes(key) ? `${round(s.n[key] / IU[key])} IU` : `${round(s.n[key])} ${NUTRIENTS[key][2]}`}</bdi>`).join(', ');

// A diary entry holds values per 100 g. A supplement is not weighed, so here 100 "grams" stand for one unit
const suppEntry = (s, amount) => ({ id: s.id, he: suppName(s, 0), en: suppName(s, 1), n: { ...s.n }, amount, grams: amount * 100, unit: [...s.unit], meal: 'supp' });

function showSupplements() {
  const logged = () => (diary[date] || []).filter((e) => e.meal === 'supp');
  // Supplements that were removed from the list, but are still in the diary of this day
  const removed = logged().filter((e) => !supplements.some((s) => s.id === e.id)).map((e) => ({ id: e.id, name: foodName(e), unit: e.unit, n: e.n || {}, iu: [], removed: true }));
  const list = [...supplements, ...removed];
  const count = (s) => (logged().find((e) => e.id === s.id) || { amount: 0 }).amount;
  screen.innerHTML = `${topBar(t('supp'), `<button class="round" id="new" aria-label="${t('newSupp')}">${icon('plus')}</button>`)}
    <p class="muted center day2">${dayName(date)}</p>
    ${list.length ? `<section class="card">${list.map((s, i) => `<div class="item two"><button data-edit="${i}" ${s.removed ? 'disabled' : ''}><b>${safe(suppName(s))}</b><small>${suppText(s)} · ${safe(s.unit[lang])}</small></button>
      <div class="count"><button class="round soft" data-change="-1" data-of="${i}" aria-label="${t('less')}: ${safe(suppName(s))}" ${count(s) ? '' : 'disabled'}>${icon('minus')}</button><b>${round(count(s))}</b><button class="round soft" data-change="1" data-of="${i}" aria-label="${t('more')}: ${safe(suppName(s))}">${icon('plus')}</button></div></div>`).join('')}</section>`
      : `<p class="muted center">${t('suppEmpty')}</p>`}
    <div class="pad"><button class="secondary wide" id="new2">${t('newSupp')}</button><p class="hint">${t('suppPowder')}</p></div>`;
  on('#new', () => go('supplement', {}));
  on('#new2', () => go('supplement', {}));
  on('[data-edit]', (b) => go('supplement', { edit: list[b.dataset.edit] }));
  on('[data-change]', (b) => {
    const s = list[b.dataset.of], amount = Math.max(0, count(s) + Number(b.dataset.change));
    const day = diary[date] || [], place = day.findIndex((e) => e.meal === 'supp' && e.id === s.id);
    if (place >= 0) day.splice(place, 1, ...(amount ? [suppEntry(s, amount)] : [])); else day.push(suppEntry(s, amount));
    diary[date] = day;
    saveDiary();
    const y = scrollY;
    render();
    scrollTo(0, y);
  });
}

// data: {} a new supplement, { edit } change one
function showSupplement(data) {
  if (!data.ready) {
    const old = data.edit || { name: '', unit: SUPP_UNITS[0], n: {}, iu: ['vitD'] };
    data.name = old.name;
    data.unit = Math.max(0, SUPP_UNITS.findIndex((u) => u[1] === old.unit[1]));
    data.iu = Object.fromEntries(Object.keys(IU).map((key) => [key, old.iu.includes(key) || (key === 'vitD' && old.n[key] == null)]));
    data.typed = Object.fromEntries(Object.keys(old.n).map((key) => [key, round(data.iu[key] ? old.n[key] / IU[key] : old.n[key])]));
    data.ready = true;
  }
  const { typed } = data;
  screen.innerHTML = `${topBar(t(data.edit ? 'editSupp' : 'newSupp'))}
    <section class="card"><h2>${t('suppInside')}</h2><div class="chips">${SUPP_KEYS.map((key) => `<button class="chip ${key in typed ? 'on' : ''}" aria-pressed="${key in typed}" data-key="${key}">${NUTRIENTS[key][lang]}</button>`).join('')}</div></section>
    ${Object.keys(typed).length ? `<section class="card"><h2>${t('suppOne')}</h2>${Object.keys(typed).map((key) => `<div class="line2 dose"><label for="d_${key}">${NUTRIENTS[key][lang]}</label>
      <input id="d_${key}" data-dose="${key}" type="number" inputmode="decimal" min="0" step="any" value="${typed[key]}">
      ${key in IU ? `<select data-iu="${key}" aria-label="${t('unit')}">${options([[1, 'IU'], [0, NUTRIENTS[key][2]]], data.iu[key] ? 1 : 0)}</select>` : `<span class="muted" dir="ltr">${NUTRIENTS[key][2]}</span>`}</div>`).join('')}
      ${PURE_KEYS.some((key) => key in typed) ? `<p class="hint">${t('suppPure')}</p>` : ''}</section>` : ''}
    <section class="card"><h2>${t('suppForm')}</h2><div class="chips">${chips('unit', SUPP_UNITS.map((u, i) => [i, u[lang]]), data.unit)}</div>
      <label class="field">${t('suppName')}<input id="suppName" value="${safe(data.name)}" autocomplete="off"></label></section>
    ${data.edit ? `<div class="pad"><button class="textbutton danger" id="delete">${icon('trash')}${t('remove')}</button></div>` : ''}
    <div class="bottom"><button class="primary" id="save">${t('save')}</button></div>`;
  const redraw = () => { const y = scrollY; render(); scrollTo(0, y); };
  $('#suppName').oninput = () => { data.name = $('#suppName').value; };
  on('[data-dose]', (el) => { typed[el.dataset.dose] = el.value; }, 'input');
  on('[data-iu]', (el) => { data.iu[el.dataset.iu] = el.value === '1'; }, 'change');
  on('[data-key]', (b) => { if (b.dataset.key in typed) delete typed[b.dataset.key]; else typed[b.dataset.key] = ''; redraw(); });
  on('[data-unit]', (b) => { data.unit = Number(b.dataset.unit); redraw(); });
  on('#save', () => {
    const n = {}, iu = [];
    for (const key in typed) {
      const amount = Number(typed[key]);
      if (!(amount > 0)) continue;
      n[key] = data.iu[key] ? amount * IU[key] : amount;
      if (data.iu[key]) iu.push(key);
    }
    if (!Object.keys(n).length) { toast(t('needDose')); return; }
    const saved = { id: data.edit ? data.edit.id : 'sup' + Date.now(), name: data.name.trim(), unit: [...SUPP_UNITS[data.unit]], n, iu };
    if (data.edit) supplements = supplements.map((s) => (s === data.edit ? saved : s)); else supplements.push(saved);
    saveSupplements();
    toast(t('saved'));
    goBack();
  });
  on('#delete', () => {
    const place = supplements.indexOf(data.edit);
    supplements.splice(place, 1);
    saveSupplements();
    goBack();
    toast(`${t('removed')}: ${suppName(data.edit)}`, () => { supplements.splice(place, 0, data.edit); saveSupplements(); render(); });
  });
}
