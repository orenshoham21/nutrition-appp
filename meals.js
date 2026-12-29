// Saved meals: several foods under one name, added to the diary in one tap.
// myMeals: [{ id, name, items }]. The items are diary entries, without the part of the day.

const mealKcal = (items) => items.reduce((sum, e) => sum + entryKcal(e), 0);
const mealRow = (m, i) => `<div class="item two"><button data-editmeal="${i}"><b>${safe(m.name)}</b><small>${kcalText(mealKcal(m.items))} · ${safe(m.items.map(foodName).join(', '))}</small></button>
  <button class="round soft" data-addmeal="${i}" aria-label="${t('addMeal')}: ${safe(m.name)}">${icon('plus')}</button></div>`;

function addMeal(m, meal) { addEntries(m.items.map((e) => ({ ...e, meal }))); }
function saveMeals() { store('myMeals', myMeals); }

// data: { items } a new meal from diary entries, { edit } change a saved meal
function showMeal(data) {
  if (!data.ready) {
    data.name = data.edit ? data.edit.name : '';
    data.items = (data.edit ? data.edit.items : data.items).map(({ meal, ...e }) => ({ ...e }));
    data.one = data.items.map((e) => e.grams / e.amount);          // grams in one unit of each food
    data.ready = true;
  }
  const { items, one } = data;
  const unitName = (e) => (e.unit[1] === TEXT.grams[1] ? t('g') : e.unit[lang]);
  screen.innerHTML = `${topBar(t(data.edit ? 'editMeal' : 'newMeal'))}
    <section class="card"><label class="field">${t('mealName')}<input id="mealName" value="${safe(data.name)}" placeholder="${t('mealExample')}" autocomplete="off"></label></section>
    <section class="card"><div class="cardhead"><h2>${t('mealFoods')}</h2><span class="muted" id="mealKcal"></span></div>
      ${items.map((e, i) => `<div class="item two part"><span><b>${safe(foodName(e))}</b><small>${safe([unitName(e), entryPrep(e)].filter(Boolean).join(' · '))}</small></span>
        <input data-amount="${i}" type="number" inputmode="decimal" min="0" step="any" value="${round(e.amount)}" aria-label="${t('amount')}: ${safe(foodName(e))}">
        <button class="round" data-remove="${i}" aria-label="${t('remove')}: ${safe(foodName(e))}">${icon('trash')}</button></div>`).join('')}</section>
    ${data.edit ? `<div class="pad"><button class="textbutton danger" id="delete">${icon('trash')}${t('remove')}</button></div>` : ''}
    <div class="bottom"><button class="primary" id="save">${t('save')}</button></div>`;
  const showKcal = () => {
    $('#mealKcal').innerHTML = kcalText(mealKcal(items));
    $('#save').disabled = !items.some((e) => e.grams > 0);
  };
  showKcal();
  $('#mealName').oninput = () => { data.name = $('#mealName').value; };
  on('[data-amount]', (el) => {
    const e = items[el.dataset.amount];
    e.amount = Number(el.value) || 0;
    e.grams = e.amount * one[el.dataset.amount];
    showKcal();
  }, 'input');
  on('[data-remove]', (b) => { items.splice(b.dataset.remove, 1); one.splice(b.dataset.remove, 1); render(); });
  on('#save', () => {
    const name = data.name.trim();
    if (!name) { toast(t('needMealName')); $('#mealName').focus(); return; }
    const same = myMeals.find((m) => m.name === name && m !== data.edit);
    if (same && !confirm(t('mealExists'))) return;
    const saved = { id: data.edit ? data.edit.id : 'meal' + Date.now(), name, items: items.filter((e) => e.grams > 0) };
    const place = data.edit ? myMeals.indexOf(data.edit) : 0;
    if (data.edit) myMeals[place] = saved; else myMeals.unshift(saved);
    myMeals = myMeals.filter((m) => m !== same);
    saveMeals();
    toast(t('saved'));
    goBack();
  });
  on('#delete', () => {
    const place = myMeals.indexOf(data.edit);
    myMeals.splice(place, 1);
    saveMeals();
    goBack();
    toast(`${t('removed')}: ${data.edit.name}`, () => { myMeals.splice(place, 0, data.edit); saveMeals(); render(); });
  });
}
