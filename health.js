// What a food is rich in, what it has too much of, food ideas for each nutrient,
// and nutrients that stay low for weeks.

// What each nutrient helps with: health claims approved in the EU (regulation 432/2012, checked by EFSA)
const GOOD_FOR = {
  protein: ['בנייה ושמירה על מסת שריר', 'building and keeping muscle mass'],
  vitA: ['ראייה, עור ומערכת החיסון', 'vision, skin and the immune system'],
  vitC: ['מערכת החיסון, יצירת קולגן, ספיגת ברזל והפחתת עייפות', 'the immune system, making collagen, absorbing iron and less tiredness'],
  vitD: ['עצמות, שרירים ומערכת החיסון', 'bones, muscles and the immune system'],
  vitE: ['הגנה על התאים מנזקי חמצון', 'protecting cells from oxidative damage'],
  vitK: ['קרישת דם ועצמות', 'blood clotting and bones'],
  b1: ['הפקת אנרגיה, הלב ומערכת העצבים', 'energy, the heart and the nervous system'],
  b2: ['הפקת אנרגיה, עור, ראייה והפחתת עייפות', 'energy, skin, vision and less tiredness'],
  b3: ['הפקת אנרגיה, מערכת העצבים והפחתת עייפות', 'energy, the nervous system and less tiredness'],
  b6: ['תפקוד נפשי, מערכת העצבים והפחתת עייפות', 'psychological function, the nervous system and less tiredness'],
  folate: ['יצירת דם, תפקוד נפשי והפחתת עייפות', 'making blood, psychological function and less tiredness'],
  b12: ['תאי דם אדומים, מערכת העצבים והפחתת עייפות', 'red blood cells, the nervous system and less tiredness'],
  choline: ['תפקוד הכבד וחילוף החומרים של שומנים', 'the liver and the way the body uses fats'],
  calcium: ['עצמות, שיניים ושרירים', 'bones, teeth and muscles'],
  iron: ['הובלת חמצן בדם, תפקוד קוגניטיבי והפחתת עייפות', 'carrying oxygen in the blood, cognitive function and less tiredness'],
  magnesium: ['שרירים, מערכת העצבים והפחתת עייפות', 'muscles, the nervous system and less tiredness'],
  phosphorus: ['עצמות, שיניים והפקת אנרגיה', 'bones, teeth and energy'],
  potassium: ['לחץ דם תקין, שרירים ומערכת העצבים', 'normal blood pressure, muscles and the nervous system'],
  zinc: ['מערכת החיסון, עור, שיער ותפקוד קוגניטיבי', 'the immune system, skin, hair and cognitive function'],
  copper: ['מערכת החיסון, הובלת ברזל והפקת אנרגיה', 'the immune system, moving iron in the body and energy'],
  selenium: ['בלוטת התריס, מערכת החיסון והגנה על התאים', 'the thyroid, the immune system and protecting cells']
};

// The name inside a sentence: "rich in vitamin C", "עשיר בוויטמין C"
function nameIn(key, afterB = false) {
  const name = NUTRIENTS[key][lang];
  if (lang === 1) return name[0].toLowerCase() + name.slice(1);
  return afterB && name[0] === 'ו' ? 'ו' + name : name;
}

// ---------- A usual portion ----------
// Grams people usually eat at once. Chosen by hand, so that a spice is not called "rich in iron"
function portion(food, version) {
  const en = food.en, prep = version.prep, kcal = version.n.kcal || 0;
  const is = (pattern) => pattern.test(en);
  switch (food.cat) {
    case 'oils': return 10;
    case 'nuts': return 30;
    case 'eggs': return is(/yolk/) ? 36 : 100;                      // two eggs
    case 'dairy':
      if (is(/milk|leben|eshel/i)) return 240;
      if (is(/yogurt/i)) return 170;
      if (is(/cottage|white cheese|ricotta|labneh/i)) return 100;
      return is(/cream|butter|mascarpone/i) ? 15 : 30;
    case 'drinks': return is(/wine/i) ? 150 : is(/beer/i) ? 330 : 240;
    case 'fruit':
      if (kcal > 200 && !(is(/coconut/i) && prep === 'raw') || is(/date$/i)) return 40;
      return is(/lemon|lime/i) ? 20 : is(/coconut/i) ? 40 : is(/avocado/i) ? 100 : 140;
    case 'vegetables':
      if (is(/garlic|ginger|hot pepper|^parsley$|coriander|dill|mint|basil|nori/i)) return 10;
      if (prep === 'dried') return 15;
      if (is(/olives|shallot|green onion|sprouts$/i) && !is(/brussels/i)) return 30;
      if (prep === 'raw' && is(/lettuce|arugula|spinach|kale|chard/i)) return 50;
      return is(/potato|^corn$/i) ? 150 : 100;
    case 'grains':
      if (prep === 'dry') return 60;
      if (['boiled', 'boiledoil', 'fried'].includes(prep)) return 150;
      return is(/flour|meal|starch|bran$|germ|semolina|crumbs/i) ? 15 : is(/flakes|granola/i) ? 40 : 60;
    case 'legumes':
      if (prep === 'dry') return 50;
      if (prep === 'toasted') return 30;
      return is(/hummus/i) ? 60 : is(/tofu|tempeh|seitan/i) ? 100 : 150;
    case 'pantry':
      if (is(/cinnamon|paprika|turmeric|cumin|pepper|salt/i)) return 3;
      return is(/chocolate|halva|tomato paste/i) ? 30 : is(/cocoa/i) ? 8 : is(/honey|syrup|sugar|jam/i) ? 20 : 15;
    case 'poultry': case 'meat': return 100;
    case 'fish': return is(/anchov/i) ? 15 : ['smoked', 'pickled'].includes(prep) ? 50 : 100;
    default: return version.units.length ? version.units[0][2] : 100;  // the user's own foods
  }
}
const dailyAmounts = () => targets() || recommendedFor(profile.sex, profile.age || 25);

// ---------- Advantages and disadvantages ----------
const HOME_COOKED = ['boiled', 'boiledoil', 'steamed', 'stewed', 'baked', 'bakedoil', 'roasted', 'grilled', 'fried', 'dryfried', 'breaded'];
const OIL_ADDED = ['fried', 'breaded', 'bakedoil', 'boiledoil'];
const satShare = (n) => (n.fat ? (n.satfat || 0) / n.fat : 0);

// "Rich in" = 20% or more of the daily recommended amount in a usual portion
// (the 20% limit is from the United States food label rules, 21 CFR 101.54)
function advantages(food, version) {
  const daily = dailyAmounts(), grams = portion(food, version), n = version.n;
  const rich = [...GROUPS.vitamins, ...GROUPS.minerals].filter((key) => key !== 'sodium' && n[key] != null && daily[key])
    .map((key) => ({ key, percent: Math.round(n[key] * grams / daily[key]) }))
    .filter((x) => x.percent >= 20).sort((a, b) => b.percent - a.percent);
  return { grams, rich, goodFat: hasGoodFat(food, version) };
}
// More than 3 g of fat in 100 g, at least 20% of the calories from unsaturated fat, and little saturated fat
function hasGoodFat(food, version) {
  const n = version.n;
  if (!['eggs', 'fish', 'nuts', 'oils', 'vegetables', 'fruit', 'legumes'].includes(food.cat)) return false;
  if (food.cat !== 'eggs' && OIL_ADDED.includes(version.prep)) return false;
  return n.fat > 3 && n.satfat != null && satShare(n) <= 0.35 && (n.fat - n.satfat) * 9 >= n.kcal * 0.2 && !disadvantages(food, version).some((x) => x.key === 'satfat');
}
// The limits are those of the red food label of the Israeli Ministry of Health, per 100 g (or 100 ml of a drink).
// Fresh eggs, nuts, tahini and oils such as olive oil are on the Ministry's green list, so their saturated fat is not marked.
// Cholesterol in food is not marked: the American Heart Association (2019) points to saturated fat
// as what matters for LDL ("bad") cholesterol, and finds an egg a day fine for healthy people.
function disadvantages(food, version) {
  const n = version.n, drink = food.cat === 'drinks' || /milk/i.test(food.en) && food.cat === 'dairy';
  const list = [];
  const mostlyGood = food.cat === 'eggs' || ['nuts', 'oils', 'fish'].includes(food.cat) && satShare(n) < 0.25;
  if (n.satfat > (drink ? 3 : 4) && !mostlyGood) list.push({ key: 'satfat', amount: n.satfat });
  if (n.sodium > (drink ? 300 : 400)) list.push({ key: 'sodium', amount: n.sodium, added: !food.own && HOME_COOKED.includes(version.prep) });
  return list;
}

function healthCard(food, version) {
  const { grams, rich, goodFat } = advantages(food, version), bad = disadvantages(food, version);
  if (!rich.length && !goodFat && !bad.length) return '';
  const row = (kind, title, text, value = '') => `<li class="${kind}">${icon(kind === 'pro' ? 'check' : 'alert')}<div><b>${title}</b>${value ? ` <bdi class="muted">${value}</bdi>` : ''}<p>${text}</p></div></li>`;
  const pros = rich.map((x) => row('pro', `${t('richIn')}${nameIn(x.key, true)}`, `${t('helps')} ${GOOD_FOR[x.key][lang]}`, x.percent + '%'));
  if (goodFat) pros.unshift(row('pro', t('goodFat'), t('goodFatText')));
  const cons = bad.map((x) => row('con', `${t('highIn')}${nameIn(x.key)}`, t(x.key === 'satfat' ? 'satfatText' : 'sodiumText') + (x.added ? ' ' + t('saltAdded') : ''), `${round(x.amount)} ${NUTRIENTS[x.key][2]} / 100 ${t('g')}`));
  return `<section class="card" id="health">
    ${pros.length ? `<h2>${t('pros')}</h2>${rich.length ? `<p class="muted">${t('ofDailyIn').replace('{x}', grams)}</p>` : ''}<ul class="points">${pros.slice(0, 4).join('')}</ul>
      ${pros.length > 4 ? `<details><summary>${t('morePros')} (${pros.length - 4})</summary><ul class="points">${pros.slice(4).join('')}</ul></details>` : ''}` : ''}
    ${cons.length ? `<h2 class="${pros.length ? 'second' : ''}">${t('cons')}</h2><ul class="points">${cons.join('')}</ul>` : ''}</section>`;
}

// ---------- Food ideas for a nutrient ----------
const IDEA_KEYS = ['protein', 'fiber', ...GROUPS.vitamins, ...GROUPS.minerals.filter((k) => k !== 'sodium'), 'carbs', 'fat'];
// The most a healthy adult should get in a day (DRI upper limits), for nutrients that one portion can pass
const DAILY_LIMIT = { vitA: 3000, selenium: 400, copper: 10, zinc: 40, iron: 45 };
const tooMuch = (key, food, amount) => amount > (DAILY_LIMIT[key] || Infinity) && !(key === 'vitA' && ['vegetables', 'fruit'].includes(food.cat));

function readyToEat(food, version) {
  if (['dry', 'frozen', 'fried', 'breaded'].includes(version.prep)) return false;
  if (/flour|meal|starch|semolina|crumbs/i.test(food.en) && food.cat === 'grains') return false;
  const cookFirst = ['poultry', 'meat', 'fish', 'eggs', 'legumes'].includes(food.cat) || /potato|eggplant|artichoke|parsnip|turnip|okra|butternut|pumpkin|leek|green beans/i.test(food.en);
  return !(cookFirst && version.prep === 'raw');
}
function ideasFor(key) {
  const best = new Map();                 // one row for "Milk 1%", "Milk 3%" and so on
  for (const food of FOODS) {
    if (key === 'carbs' && !['grains', 'legumes', 'fruit', 'vegetables'].includes(food.cat)) continue;
    for (const version of food.preps) {
      if (!readyToEat(food, version) || !version.n[key] || (key === 'fat' && !hasGoodFat(food, version))) continue;
      const grams = portion(food, version), amount = version.n[key] * grams / 100;
      const group = food.cat + food.en.replace(/,? \d.*$/, '').replace(/ \(.*/, '');
      if (!best.has(group) || best.get(group).amount < amount) best.set(group, { food, version, grams, amount });
    }
  }
  // At most 5 from each kind of food, so that the list is not 30 cuts of beef
  const count = {};
  const last = (x) => (tooMuch(key, x.food, x.amount) ? 1 : 0);   // portions over the daily maximum go to the end
  return [...best.values()].sort((a, b) => last(a) - last(b) || b.amount - a.amount)
    .filter((x) => (count[x.food.cat] = (count[x.food.cat] || 0) + 1) <= 5).slice(0, 30);
}

let ideaKey = 'protein';
function showIdeas(data) {
  if (data.key) { ideaKey = data.key; delete data.key; }
  const key = ideaKey, daily = dailyAmounts()[key], list = ideasFor(key), isTab = stack.length === 1;
  screen.innerHTML = `${isTab ? `<header class="hero small"><h1>${t('ideasTitle')}</h1></header>` : topBar(t('ideasTitle'))}
    <div class="chips scroll">${chips('idea', IDEA_KEYS.map((k) => [k, NUTRIENTS[k][lang]]), key)}</div>
    <section class="card"><h2>${t('foodsWith')}${nameIn(key)}</h2>
      ${GOOD_FOR[key] ? `<p class="muted">${t('helps')} ${GOOD_FOR[key][lang]}</p>` : ''}
      <p class="muted gap">${t(daily ? 'ideasNote' : 'ideasNoGoal')}</p>
      ${list.map((x, i) => {
        const prep = prepName(x.version.prep, x.food.cat), percent = daily ? Math.round(x.amount / daily * 100) : 0;
        const tags = [...disadvantages(x.food, x.version).map((d) => t('highIn') + nameIn(d.key)), ...(tooMuch(key, x.food, x.amount) ? [t('overLimit')] : [])];
        return `<button class="item idea" data-food="${i}"><span><b>${safe(foodName(x.food))}</b><small>${x.grams} ${t('g')}${prep ? ' · ' + prep : ''}</small>${tags.map((tag) => `<em>${tag}</em>`).join('')}</span>
          <span class="kcal">${percent ? percent + '%' : ''}<small dir="ltr">${round(x.amount)} ${NUTRIENTS[key][2]}</small></span>${percent ? `<span class="line"><i style="width:${Math.min(100, percent)}%"></i></span>` : ''}</button>`;
      }).join('')}</section>`;
  on('[data-idea]', (b) => { ideaKey = b.dataset.idea; const x = $('.chips.scroll').scrollLeft; render(); $('.chips.scroll').scrollLeft = x; scrollTo(0, 0); });
  on('[data-food]', (b) => {
    const { food, version, grams } = list[b.dataset.food];
    addState = { q: '', cat: 'history', meal: mealNow() };
    go('food', { food, version, amount: grams });
  });
  const chosen = screen.querySelector('.chips .on');
  if (chosen) chosen.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// ---------- Nutrients that stay low for weeks ----------
// Compared with the "average requirement" (EAR) of adults, the number used to check if a person's usual intake is enough.
// It is lower than the daily recommended amount. Vitamin K, choline, potassium and fibre have no such number, so they are not checked.
// Age groups: [19-30, 31-50, 51-70, over 70]
const REQUIREMENT = {
  male: {
    vitA: [625, 625, 625, 625], vitC: [75, 75, 75, 75], vitD: [10, 10, 10, 10], vitE: [12, 12, 12, 12], b1: [1, 1, 1, 1], b2: [1.1, 1.1, 1.1, 1.1],
    b3: [12, 12, 12, 12], b6: [1.1, 1.1, 1.4, 1.4], folate: [320, 320, 320, 320], b12: [2, 2, 2, 2], calcium: [800, 800, 800, 1000], iron: [6, 6, 6, 6],
    magnesium: [330, 350, 350, 350], phosphorus: [580, 580, 580, 580], zinc: [9.4, 9.4, 9.4, 9.4], copper: [0.7, 0.7, 0.7, 0.7], selenium: [45, 45, 45, 45]
  },
  female: {
    vitA: [500, 500, 500, 500], vitC: [60, 60, 60, 60], vitD: [10, 10, 10, 10], vitE: [12, 12, 12, 12], b1: [0.9, 0.9, 0.9, 0.9], b2: [0.9, 0.9, 0.9, 0.9],
    b3: [11, 11, 11, 11], b6: [1.1, 1.1, 1.3, 1.3], folate: [320, 320, 320, 320], b12: [2, 2, 2, 2], calcium: [800, 800, 1000, 1000], iron: [8.1, 8.1, 5, 5],
    magnesium: [255, 265, 265, 265], phosphorus: [580, 580, 580, 580], zinc: [6.8, 6.8, 6.8, 6.8], copper: [0.7, 0.7, 0.7, 0.7], selenium: [45, 45, 45, 45]
  }
};
// What a real, long deficiency can cause (fact sheets of the NIH Office of Dietary Supplements)
const LONG_LOW = {
  vitA: ['קושי לראות בחושך', 'trouble seeing in the dark'],
  vitC: ['עייפות, דלקת חניכיים ומצב רוח ירוד', 'tiredness, inflamed gums and low mood'],
  vitD: ['כאבי עצמות וחולשת שרירים', 'bone pain and muscle weakness'],
  vitE: ['פגיעה בעצבים ובשרירים וחולשה של מערכת החיסון', 'nerve and muscle damage and a weaker immune system'],
  b1: ['בלבול, בעיות זיכרון, חולשת שרירים וירידה בתיאבון', 'confusion, memory problems, weak muscles and less appetite'],
  b2: ['פצעים בזוויות הפה, בעיות עור ונשירת שיער', 'sores at the corners of the mouth, skin problems and hair loss'],
  b3: ['עייפות קיצונית, כאבי ראש, דיכאון ובעיות עור', 'extreme tiredness, headaches, depression and skin problems'],
  b6: ['דיכאון, בלבול, אנמיה וחולשה של מערכת החיסון', 'depression, confusion, anemia and a weaker immune system'],
  folate: ['אנמיה, עייפות, קושי להתרכז ועצבנות', 'anemia, tiredness, trouble concentrating and irritability'],
  b12: ['עייפות, דיכאון, בעיות זיכרון ופגיעה בעצבים', 'tiredness, depression, memory problems and nerve damage'],
  calcium: ['עצמות חלשות ושבירות', 'weak and fragile bones'],
  iron: ['אנמיה, עייפות, חולשה וקושי להתרכז', 'anemia, tiredness, weakness and trouble concentrating'],
  magnesium: ['עייפות, חולשה וירידה בתיאבון, ובהמשך התכווצויות שרירים', 'tiredness, weakness and less appetite, and later muscle cramps'],
  phosphorus: ['חולשת שרירים, כאבי עצמות וירידה בתיאבון', 'weak muscles, bone pain and less appetite'],
  zinc: ['חולשה של מערכת החיסון ונשירת שיער', 'a weaker immune system and hair loss'],
  copper: ['עייפות קיצונית ופגיעה ברקמות החיבור', 'extreme tiredness and damage to connective tissue'],
  selenium: ['פגיעה בלב במחסור חמור', 'heart damage in a severe deficiency']
};
const LONG_DAYS = 28, LONG_MIN = 14;

// Checks the 28 days before today. Counts only days that look fully logged (at least half of the calorie target)
function longLow() {
  const goal = targets();
  if (!goal || profile.age < 19) return [];
  const days = [];
  for (let k = 1; k <= LONG_DAYS; k++) {
    const list = diary[addDays(today(), -k)] || [];
    if (list.reduce((sum, e) => sum + entryKcal(e), 0) >= goal.kcal / 2) days.push(list);
  }
  if (days.length < LONG_MIN) return [];
  const all = days.flat(), { sum } = totals(all);
  const group = profile.age <= 30 ? 0 : profile.age <= 50 ? 1 : profile.age <= 70 ? 2 : 3;
  const need = REQUIREMENT[profile.sex];
  return Object.keys(need).filter((key) => {
    // Foods with no number for this nutrient would make it look low for no reason
    const unknown = all.filter((e) => entryValues(e)[key] == null).reduce((kcal, e) => kcal + entryKcal(e), 0);
    return unknown <= sum.kcal * 0.2;
  }).map((key) => {
    // The body also makes niacin (B3) from protein: about 1 mg for every 6 g
    const amount = (sum[key] || 0) + (key === 'b3' ? (sum.protein || 0) / 6 : 0);
    return { key, average: amount / days.length, need: need[key][group], days: days.length };
  }).filter((x) => x.average < x.need).sort((a, b) => a.average / a.need - b.average / b.need);
}

// On the diary: shown until it is opened, then again after a week or when another nutrient is low
function longLowBanner() {
  const low = longLow(), seen = load('lowSeen', { day: '2000-01-01', keys: [] });
  if (!low.length || (daysBetween(seen.day, today()) < 7 && low.every((x) => seen.keys.includes(x.key)))) return '';
  return `<button class="note link bell" id="longLow">${icon('alert')}<span><b>${t('longLow')}</b>${low.map((x) => NUTRIENTS[x.key][lang]).join(', ')}</span></button>`;
}
function openLongLow() {
  store('lowSeen', { day: today(), keys: longLow().map((x) => x.key) });
  openTab('nutrients');
}
function longLowCard() {
  const low = longLow();
  if (!low.length) return '';
  return `<section class="card" id="longLowCard"><h2>${t('longLow')}</h2><p class="muted">${t('longLowNote').replace('{x}', low[0].days)}</p>
    <ul class="points">${low.map((x) => `<li class="con">${icon('alert')}<div><b>${NUTRIENTS[x.key][lang]}</b>
      <p>${t('yourAverage')} <bdi>${round(x.average)}</bdi>, ${t('needAverage')} <bdi>${x.need} ${NUTRIENTS[x.key][2]}</bdi></p>
      <p>${t('canCause')} ${LONG_LOW[x.key][lang]}.${x.key === 'vitD' ? ' ' + t('sunNote') : ''}</p>
      <button class="textbutton" data-ideas="${x.key}">${t('foodsWith')}${nameIn(x.key)}</button></div></li>`).join('')}</ul>
    <p class="hint">${t('longLowTest')}</p></section>`;
}
