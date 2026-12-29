// Turns a sentence such as "150 גרם אנטריקוט קיווי בינוני ו2 תפוחי אדמה עם 4 אגוזי מלך"
// into a list of foods with amounts. Works on the phone, without any server.

// ---------- 1. Clean the text ----------

// Same letters for the same sound: no niqqud, no quote marks, no final letters, no double yod/vav
function plain(text) {
  const finals = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  return String(text).toLowerCase()
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/['"׳״’‘”“`]/g, '')
    .replace(/[ךםןףץ]/g, (c) => finals[c])
    .replace(/יי/g, 'י').replace(/וו/g, 'ו');
}

function words(text) {
  return plain(text)
    .replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ')
    .replace(/(\d+)\s*\/\s*(\d+)/g, (all, a, b) => ' ' + a / b + ' ')
    .replace(/(\d),(\d{3})\b/g, '$1$2')
    .replace(/(\d+(?:\.\d+)?)\s*(?:%|אחוזימ|אחוז|percent)/g, ' $1% ')
    .replace(/(\d%?)([a-zא-ת])/g, '$1 $2').replace(/([a-zא-ת])(\d)/g, '$1 $2')
    .replace(/(\d)\.(?!\d)/g, '$1 , ').replace(/([^\d])\./g, '$1 , ')
    .replace(/[,;+\n]/g, ' , ').replace(/[^\w%.,א-ת]+/g, ' ')
    .split(' ').filter(Boolean);
}

// Removes plural and gender endings: ביצים, ביצה -> ביצ
function stem(word) {
  if (/[א-ת]/.test(word)) {
    for (const end of ['יות', 'ימ', 'ות', 'ית', 'יה', 'ה', 'ת', 'י']) {
      if (word.endsWith(end) && word.length - end.length >= 3) return word.slice(0, -end.length);
    }
    return word;
  }
  if (word.length < 4) return word;
  return word.replace(/ies$/, 'y').replace(/(o|ch|sh|x|ss)es$/, '$1').replace(/([^s])s$/, '$1');
}

// A Hebrew word can carry small words in front of it: ו, ה, ב, ל, ש, מ, כ
function forms(word) {
  const list = [word];
  if (/^[והבלשמכ][א-ת]{2,}/.test(word)) list.push(word.slice(1));
  if (/^ו[הבלשמכ][א-ת]{2,}/.test(word)) list.push(word.slice(2));
  return list;
}

// ---------- 2. Word lists ----------

const wordMap = (groups) => {
  const map = {};
  for (const [value, list] of groups) for (const w of list.split(' ')) map[plain(w)] = value;
  return map;
};

const NUMBER_WORDS = wordMap([
  [1, 'אחד אחת one a an'], [2, 'שני שתי שניים שתיים two'], [3, 'שלוש שלושה שלושת three'], [4, 'ארבע ארבעה ארבעת four'],
  [5, 'חמש חמישה חמשת five'], [6, 'שש שישה ששה six'], [7, 'שבע שבעה seven'], [8, 'שמונה eight'], [9, 'תשע תשעה nine'],
  [10, 'עשר עשרה ten'], [11, 'eleven'], [12, 'תריסר twelve dozen'], [13, 'thirteen'], [14, 'fourteen'], [15, 'fifteen'],
  [16, 'sixteen'], [17, 'seventeen'], [18, 'eighteen'], [19, 'nineteen'], [20, 'עשרים twenty'], [30, 'שלושים thirty'],
  [40, 'ארבעים forty'], [50, 'חמישים fifty'], [60, 'שישים ששים sixty'], [70, 'שבעים seventy'], [80, 'שמונים eighty'],
  [90, 'תשעים ninety'], [100, 'מאה hundred'], [200, 'מאתיים'], [1000, 'אלף thousand']
]);
const FRACTIONS = wordMap([[0.5, 'חצי half'], [0.25, 'רבע quarter'], [1 / 3, 'שליש third']]);

const UNIT_WORDS = wordMap([
  ['g', 'גרם גרמים גר ג g gr gram grams'], ['kg', 'קילו קילוגרם קג kg kilo kilos kilogram kilograms'],
  ['ml', 'מל מיליליטר ml milliliter milliliters'], ['liter', 'ליטר liter liters litre'],
  ['tablespoon', 'כף כפות tablespoon tablespoons tbsp'], ['teaspoon', 'כפית כפיות teaspoon teaspoons tsp'],
  ['cup', 'כוס כוסות cup cups glass'], ['slice', 'פרוסה פרוסות פרוסת slice slices'],
  ['unit', 'יחידה יחידות יחידת unit units piece pieces חתיכה חתיכות'], ['tub', 'גביע גביעים tub'],
  ['can', 'קופסה קופסא קופסת קופסאות פחית פחיות can cans tin'], ['handful', 'חופן handful'],
  ['clove', 'שן שיני שיניים clove cloves'], ['leaf', 'עלה עלי עלים leaf leaves'], ['wedge', 'פלח פלחי פלחים wedge wedges'],
  ['serving', 'מנה מנות מנת serving servings portion'], ['cube', 'קוביה קוביות קוביית cube cubes'], ['stalk', 'גבעול גבעולי stalk stalks'],
  ['scoop', 'סקופ סקופים scoop scoops']
]);
// The unit names in foods.js that fit each spoken unit, best first
const UNIT_NAMES = {
  tablespoon: ['כף'], teaspoon: ['כפית'], cup: ['כוס', 'כוס קוביות', 'כוס פרוסות', 'כוס קצוץ', 'כוס מעוך'],
  slice: ['פרוסה', 'פרוסה בינונית', 'פרוסה דקה', 'פרוסה עבה'], tub: ['גביע', 'קופסה', 'גביע קטן', 'אריזה אישית'],
  can: ['פחית', 'קופסה'], handful: ['חופן'], clove: ['שן'], leaf: ['עלה'], wedge: ['פלח'],
  serving: ['מנה', 'מנה בינונית'], cube: ['ריבוע/ קוביה'], stalk: ['גבעול'], scoop: ['סקופ'],
  unit: ['יחידה בינונית', 'יחידה', 'פיתה', 'לחמניה', 'פילה בינוני', 'בינוני ללא עצם', 'עיגול/כדור', 'קלח', 'קציצה בינונית', 'פרוסה', 'פרוסה בינונית', 'יחידה קטנה', 'יחידה גדולה'],
  'small unit': ['יחידה קטנה', 'פילה קטן', 'קטן ללא עצם', 'קציצה קטנה', 'מנה קטנה', 'יחידה קטנה מאד'],
  'medium unit': ['יחידה בינונית', 'פילה בינוני', 'בינוני ללא עצם', 'קציצה בינונית', 'יחידה', 'מנה בינונית'],
  'large unit': ['יחידה גדולה', 'פילה גדול', 'גדול ללא עצם', 'קציצה גדולה', 'מנה גדולה', 'יחידה גדולה מאד'],
  'small slice': ['פרוסה דקה', 'פרוסה'], 'medium slice': ['פרוסה בינונית', 'פרוסה'], 'large slice': ['פרוסה עבה', 'פרוסה'],
  'small serving': ['מנה קטנה', 'מנה'], 'medium serving': ['מנה בינונית', 'מנה'], 'large serving': ['מנה גדולה', 'מנה'],
  'small tub': ['גביע קטן', 'גביע']
};
const SIZE_WORDS = wordMap([
  ['small', 'קטן קטנה קטנים קטנות small little דק דקה דקות thin'], ['medium', 'בינוני בינונית בינוניים בינוניות medium regular'],
  ['large', 'גדול גדולה גדולים גדולות large big עבה עבות thick']
]);

// Spoken cooking word -> the cooking methods in foods.js that fit it, best first
const PREP_WORDS = {};
for (const [preps, list] of [
  ['boiled stewed steamed', 'מבושל מבושלת מבושלים מבושלות קשה קשות boiled'],
  ['boiled stewed grilled roasted baked steamed', 'cooked'], ['stewed boiled', 'stewed braised'],
  ['steamed boiled', 'מאודה מאודים מאודות steamed'],
  ['baked roasted bakedoil', 'אפוי אפויה אפויים אפויות בתנור baked'],
  ['roasted grilled baked', 'צלוי צלויה צלויים צלויות roasted roast'],
  ['grilled roasted baked', 'בגריל גריל האש מנגל בפלנצה grilled broiled barbecued'],
  ['fried dryfried breaded', 'מטוגן מטוגנת מטוגנים מטוגנות עין מקושקשת מקושקשות fried scrambled'],
  ['breaded fried', 'בציפוי מצופה מצופים פירורים breaded'],
  ['toasted roasted grilled', 'קלוי קלויה קלויים קלויות toasted'],
  ['raw dry', 'נא נאה חי חיה טרי טריה טריים טריות raw uncooked fresh'],
  ['dry dried', 'יבש יבשה יבשים יבשות dry'], ['dried dry', 'מיובש מיובשת מיובשים מיובשות dried'],
  ['frozen', 'קפוא קפואה קפואים קפואות frozen'], ['smoked', 'מעושן מעושנת מעושנים smoked'],
  ['pickled', 'כבוש כבושה כבושים חמוץ חמוצים pickled'], ['canned cannedoil', 'משומר משומרת משומרים בשימורים שימורים canned'],
  ['canned boiled', 'במים'], ['cannedoil fried bakedoil boiledoil', 'בשמן'], ['soft', 'רכה רכות soft'], ['poached', 'עלומה עלומות שלוקה poached']
]) for (const w of list.split(' ')) PREP_WORDS[plain(w)] = preps.split(' ');

const AND_WORDS = wordMap([[true, ', ו עם וגם גם ועוד ואז and with plus also then']]);
const SKIP_WORDS = wordMap([[true, 'של אכלתי שתיתי אני היה לי היום את על בערך עוד לארוחת בוקר צהריים ערב חתוך חתוכה חתוכים חתוכות קצוץ קצוצה טעים chopped diced sliced of the i ate had some about for breakfast lunch dinner']]);
const NOT_WORDS = wordMap([[true, 'לא not']]);
const WITHOUT_WORDS = wordMap([[true, 'בלי ללא without no']]);
const STEAK_WORDS = ['סטייק', 'steak'].map(plain);

// Short everyday names. Value: food id, or food id:cooking method
const SHORT_NAMES = {
  'חביתה': 't1561:fried', 'ביצת עין': 't1561:fried', 'ביצייה': 't1561:fried', 'חלבון': 't1574', 'עוף': 't8803', 'חזה': 't8803', 'פרגית': 't883',
  'כנפיים': 't897', 'שניצל': 't9755:breaded', 'הודו': 't946', 'סטייק': 't612', 'בקר': 't612', 'בשר': 't612', 'בשר טחון': 't655', 'בקר טחון': 't655', 'גולש': 't634',
  'תפוד': 't3449', 'תפוא': 't3449', 'צ\'יפס': 't3449:fried', 'תפוח': 't3201', 'תפוח ירוק': 't3201', 'תפוח אדום': 't3201', 'שרי': 't3663c', 'פלפל': 't3839', 'גמבה': 't3839', 'כרוב': 't3767', 'חמוצים': 't3793:pickled',
  'אפונה': 't3833', 'שעועית': 't1607', 'זיתים': 't4279', 'אורז': 't2730', 'ספגטי': 't8823', 'מקרוני': 't8823', 'פנה': 't8823', 'אטריות': 't8823',
  'קוואקר': 't8199', 'דייסה': 't8199:boiled', 'לחם': 't2062', 'לחם מלא': 't8348', 'פריכיות': 't2566', 'פריכית': 't2566', 'טורטיה': 't9729',
  'חלב': 't15', 'קוטג\'': 't494', 'גבינה לבנה': 't532', 'גבינה צהובה': 't8606', 'גבינה בולגרית': 't435', 'בולגרית': 't435', 'פטה': 't484', 'צפתית': 't450',
  'מוצרלה': 't8607', 'לאבנה': 't8519', 'יוגורט': 't62', 'יוגורט יווני': 'u1256', 'שמנת': 't285', 'שמנת חמוצה': 't285', 'גבינת שמנת': 't554', 'שמנת מתוקה': 't269', 'גבינה': 't532',
  'שמן': 't4443', 'טחינה': 't1898', 'חומוס': 't1646', 'גרגירי חומוס': 't1655', 'סלט חומוס': 't1646', 'אגוזים': 't1854', 'קשיו': 't1828', 'לוז': 't1834', 'פקאנים': 't1845',
  'גרעינים': 't1873', 'גרעינים שחורים': 't1873', 'גרעינים לבנים': 't1869', 'צ\'יה': 't9440', 'פשתן': 't1899', 'תמר': 't8213', 'מג\'הול': 't8213', 'חמוציות': 't3170',
  'שוקולד': 't4644', 'שוקולד מריר': 't8810', 'סוכר': 't4500', 'מייפל': 't4528', 'קקאו': 't245', 'קפה': 't4806', 'קפה שחור': 't4806', 'תה': 't4838', 'מיץ תפוזים': 't3148',
  'קולה זירו': 't4844', 'קולה בלי סוכר': 't4844', 'קולה ללא סוכר': 't4844', 'זירו': 't4844', 'קולה': 't4843', 'אבקת חלבון': 't258', 'קמח': 't1910', 'קמח חיטה': 't1910', 'קמח כוסמין': 't8819', 'טופו': 't10141', 'קוקוס': 't1832',
  'green apple': 't3201', 'red apple': 't3201', 'omelette': 't1561:fried', 'omelet': 't1561:fried', 'chicken': 't8803', 'schnitzel': 't9755:breaded', 'turkey': 't946', 'steak': 't612', 'beef': 't612',
  'ground beef': 't655', 'ribeye': 't600', 'rib eye': 't600', 'entrecote': 't600', 'fries': 't3449:fried', 'french fries': 't3449:fried', 'pepper': 't3839', 'cabbage': 't3767',
  'peas': 't3833', 'beans': 't1607', 'olives': 't4279', 'rice': 't2730', 'spaghetti': 't8823', 'noodles': 't8823', 'oats': 't8199', 'oatmeal': 't8199:boiled', 'bread': 't2062',
  'milk': 't15', 'cottage': 't494', 'cottage cheese': 't494', 'white cheese': 't532', 'yellow cheese': 't8606', 'cheese': 't8606', 'feta': 't484', 'yogurt': 't62', 'greek yogurt': 'u1256',
  'sour cream': 't285', 'cream cheese': 't554', 'oil': 't4443', 'tahini': 't1898', 'hummus': 't1646', 'nuts': 't1854', 'date': 't8213', 'chocolate': 't4644', 'dark chocolate': 't8810',
  'sugar': 't4500', 'coffee': 't4806', 'tea': 't4838', 'orange juice': 't3148', 'protein powder': 't258', 'whey': 't258', 'tofu': 't10141', 'coke': 't4843', 'coke zero': 't4844', 'flour': 't1910'
};

// ---------- 3. Find foods in the text ----------

const NOT_A_NAME = ['קפוא', 'ממרח'];

// Every way to say every food: [{ words, food, prep }]
function buildNames(foods) {
  const names = [];
  const add = (text, food, prep, short) => {
    const list = words(text).filter((w) => w !== ',');
    if (list.length) names.push({ words: list, food, prep, short });
  };
  const byId = new Map(foods.map((f) => [f.id, f]));
  for (const name in SHORT_NAMES) {
    const [id, prep] = SHORT_NAMES[name].split(':');
    if (byId.has(id)) add(name, byId.get(id), prep, true);
  }
  for (const food of foods) {
    for (const full of new Set([food.he, food.en])) {
      const inside = (full.match(/\(([^)]*)\)/) || [])[1];
      const parts = [...full.replace(/\([^)]*\)/, ' ').split(' / '), inside];
      for (const part of parts) {
        if (!part || NOT_A_NAME.includes(part)) continue;
        add(part, food);
        if (part.includes(',')) add(part.split(',')[0], food);                    // "Fava beans, dried" is also "Fava beans"
        const short = part.replace(/ שומן$/, '');
        if (short !== part) add(short, food);
        if (/\d%$/.test(short)) add(short.replace(/[\d.-]+%$/, ''), food);        // קוטג' 5% is also קוטג'
      }
      if (food.own) {                                                            // the first words of my own foods
        const list = words(full);
        for (let k = 1; k < list.length; k++) if (list[k - 1].length > 2) names.push({ words: list.slice(0, k), food });
      }
    }
  }
  return names;
}

// The longest food name that starts at word i
function findFood(list, i, names) {
  let best = null;
  for (const name of names) {
    const size = name.words.length;
    if (i + size > list.length || (best && size < best.size)) continue;
    let points = 0;
    const fits = name.words.every((want, k) => {
      const options = k === 0 ? forms(list[i]) : [list[i + k], list[i + k].replace(/^ה(?=[א-ת]{3})/, '')];
      if (options.includes(want)) { points += options[0] === want ? 3 : 2; return true; }
      if (!/\d/.test(want) && options.some((o) => stem(o) === stem(want))) { points += stem(options[0]) === stem(want) ? 1 : 0; return true; }
      return false;
    });
    if (!fits) continue;
    if (!best || size > best.size || points > best.points) best = { size, points, matches: [name] };
    else if (points === best.points) best.matches.push(name);
  }
  return best;
}

function findNumber(list, i) {
  const lookup = (map, word, and) => {
    if (word === undefined) return undefined;
    if (Object.hasOwn(map, word)) return map[word];
    const rest = word.startsWith('ו') ? word.slice(1) : '';
    return and && Object.hasOwn(map, rest) ? map[rest] : undefined;
  };
  let value = null, at = i;
  if (/^\d+(\.\d+)?$/.test(list[at])) value = Number(list[at++]);
  else {
    for (; at < list.length; at++) {
      const joined = at > i && (list[at] === 'ו' || list[at] === 'and') && lookup(NUMBER_WORDS, list[at + 1]) > 0 && value >= 20;
      const word = joined ? list[at + 1] : list[at];
      const n = lookup(NUMBER_WORDS, at === i ? forms(word).find((f) => Object.hasOwn(NUMBER_WORDS, f)) : word, true);
      if (n === undefined) {
        if (list[at] === plain('מאות') && value) { value *= 100; continue; }
        if (list[at] === plain('רבעי') && value) return { value: value / 4, size: at + 1 - i };
        break;
      }
      if (value === null) value = n;
      else if (n >= 100 && value < n) value *= n;                      // two hundred
      else if (n === 10 && value < 10) value += 10;                    // חמש עשרה
      else if ((value % 100 === 0 && n < 100) || (value >= 20 && value % 10 === 0 && n < 10)) value += n;
      else break;
      if (joined) at++;
    }
    if (value === null || (value === 1 && lookup(FRACTIONS, list[at]))) {
      const part = lookup(FRACTIONS, list[at], true);
      return part ? { value: part, size: at + 1 - i, plus: list[at].startsWith('ו') } : value === null ? null : { value, size: at - i };
    }
  }
  // "2 וחצי", "one and a half"
  let next = at;
  if (list[next] === 'ו' || list[next] === 'and') next++;
  if (list[next] === 'a') next++;
  if (next > at || (list[next] || '').startsWith('ו')) {
    const part = lookup(FRACTIONS, list[next], true);
    if (part) return { value: value + part, size: next + 1 - i };
  }
  return { value, size: at - i };
}

// Text -> [{ type: 'food' | 'number' | 'unit' | 'size' | 'prep' | 'and' | 'unknown', ... }]
function readWords(list, names) {
  const parts = [];
  const known = (map, word) => forms(word).find((f) => Object.hasOwn(map, f));
  for (let i = 0; i < list.length;) {
    const word = list[i];
    const andBefore = word.startsWith('ו') && word.length > 2;
    const push = (part, size) => {
      const isAnd = andBefore && !(part.type === 'number' && part.plus) && !(part.type === 'food' && list[i] === part.first);
      if (isAnd) parts.push({ type: 'and' });
      parts.push(part);
      i += size;
    };
    if (Object.hasOwn(AND_WORDS, word)) { parts.push({ type: 'and' }); i++; continue; }
    const next = list[i + 1] || '';
    if (Object.hasOwn(NOT_WORDS, word) && known(PREP_WORDS, next)) { parts.push({ type: 'prep', preps: ['raw', 'dry'] }); i += 2; continue; }
    if (Object.hasOwn(WITHOUT_WORDS, word) && [plain('שמן'), 'oil'].includes(next)) { parts.push({ type: 'prep', preps: ['dryfried', 'baked'], noOil: true }); i += 2; continue; }
    if (known(WITHOUT_WORDS, word)) {                                    // "קפה בלי סוכר": the sugar was not eaten
      const notEaten = findFood(list, i + 1, names);
      if (notEaten) { i += 1 + notEaten.size; continue; }
    }
    if (word === plain('במים') || word === plain('בשמן')) { parts.push({ type: 'prep', preps: PREP_WORDS[word] }); i++; continue; }
    const food = findFood(list, i, names);
    const isTool = known(UNIT_WORDS, word) || known(PREP_WORDS, word) || known(SIZE_WORDS, word);
    if (food && (food.size > 1 || !isTool)) {
      push({ type: 'food', matches: food.matches, first: food.matches[0].words[0], hebrew: /[א-ת]/.test(word) }, food.size);
      continue;
    }
    const number = findNumber(list, i);
    if (number) {
      const before = parts[parts.length - 1];
      const plus = number.plus && before && ['unit', 'number'].includes(before.type);     // כוס וחצי
      push({ type: 'number', value: number.value, plus, one: /^ו?אח[דת]$/.test(word) }, number.size);
      continue;
    }
    const unit = known(UNIT_WORDS, word), size = known(SIZE_WORDS, word), prep = known(PREP_WORDS, word);
    if (unit) push({ type: 'unit', unit: UNIT_WORDS[unit] }, 1);
    else if (size) push({ type: 'size', size: SIZE_WORDS[size] }, 1);
    else if (prep) push({ type: 'prep', preps: PREP_WORDS[prep] }, 1);
    else if (known(SKIP_WORDS, word)) i++;
    else push({ type: 'unknown', word }, 1);
  }
  return parts;
}

const isAmount = (p) => p.type === 'number' || p.type === 'unit';

// The words between two foods: how many of them belong to the first one?
function splitPoint(gap, hasNumber, amountsComeAfter, hebrew) {
  const firstAnd = gap.findIndex((p) => p.type === 'and');
  if (firstAnd >= 0) {
    // "אנטריקוט, 150 גרם, קיווי"
    const lastAnd = gap.map((p) => p.type).lastIndexOf('and');
    if (firstAnd === 0 && lastAnd === gap.length - 1 && !hasNumber && gap.some(isAmount)) return lastAnd;
    return firstAnd;
  }
  if (gap.length && gap[0].one && !hasNumber) return 1;                                   // תפוח אחד
  let k = 0;
  while (k < gap.length && ((amountsComeAfter && !hasNumber) || (hebrew && !isAmount(gap[k])))) k++;
  return k;
}

// Returns { items: [{ matches, number, unit, size, preps, noOil }], unknown: [words] }
function understand(text, names) {
  // "סטייק סינטה" and "sirloin steak" are one food: the name of the cut stays
  const isSteak = (p) => p.type === 'food' && p.matches.every((m) => m.words.length === 1 && STEAK_WORDS.includes(m.words[0]));
  const isCut = (p) => p && p.type === 'food' && !isSteak(p) && ['meat', 'poultry', 'fish'].includes(p.matches[0].food.cat);
  const parts = readWords(words(text), names).filter((p, i, all) => !(isSteak(p) && (isCut(all[i - 1]) || isCut(all[i + 1]))));
  const places = parts.map((p, i) => (p.type === 'food' ? i : -1)).filter((i) => i >= 0);
  const unknown = parts.filter((p) => p.type === 'unknown').map((p) => p.word);
  const items = places.map((i) => ({ matches: parts[i].matches, preps: null, number: null, unit: null, size: null }));
  if (!items.length) return { items, unknown };

  const give = (item, list) => {
    for (const p of list) {
      if (p.type === 'number') item.number = p.plus ? (item.number ?? 1) + p.value : (item.number ?? p.value);
      if (p.type === 'unit') item.unit = item.unit || p.unit;
      if (p.type === 'size') item.size = item.size || p.size;
      if (p.type === 'prep') item.preps = p.noOil && item.preps && !item.preps.includes('fried') ? item.preps : p.noOil ? p.preps : item.preps || p.preps;
    }
  };
  const start = parts.slice(0, places[0]);
  const end = parts.slice(places[places.length - 1] + 1);
  const amountsComeAfter = !start.some(isAmount) && end.some(isAmount);
  give(items[0], start);
  for (let k = 0; k + 1 < places.length; k++) {
    const gap = parts.slice(places[k] + 1, places[k + 1]);
    const cut = splitPoint(gap, items[k].number !== null, amountsComeAfter, parts[places[k]].hebrew);
    give(items[k], gap.slice(0, cut));
    give(items[k + 1], gap.slice(cut));
  }
  give(items[items.length - 1], end);

  // "חביתה משתי ביצים" is one food, not two
  for (let k = items.length - 2; k >= 0; k--) {
    const [a, b] = [items[k], items[k + 1]];
    const joined = parts.slice(places[k] + 1, places[k + 1]).some((p) => p.type === 'and');
    const recipe = a.matches.find((m) => m.prep && b.matches.some((other) => other.food === m.food));
    if (!joined && recipe && a.number === null && !a.unit) {
      items.splice(k, 2, { ...b, matches: [recipe], preps: [recipe.prep] });
    }
  }
  return { items, unknown };
}

// ---------- 4. Choose the cooking method and the grams ----------

// Is there a real difference between weighing this food raw and cooked?
const PLAIN_COOKING = ['raw', 'dry', 'boiled', 'steamed', 'stewed', 'baked', 'roasted', 'grilled', 'dryfried'];
function prepMatters(food) {
  const kcal = food.preps.filter((p) => PLAIN_COOKING.includes(p.prep)).map((p) => p.n.kcal);
  return kcal.length > 1 && Math.max(...kcal) - Math.min(...kcal) >= 30;
}

// lastUsed(food) returns the newest diary entry of this food, or undefined
function resolve(item, lastUsed) {
  const notes = [];
  const choices = [...new Set(item.matches.map((m) => m.food))];
  const used = choices.filter(lastUsed);
  const food = used[0] || choices[0];
  const last = lastUsed(food);
  const names = item.matches.filter((m) => m.food === food);
  const said = item.preps || (names.every((m) => m.prep) ? [names[0].prep] : null);

  let version = null;
  if (said) {
    version = said.map((s) => food.preps.find((p) => p.prep === s)).find(Boolean);
    if (!version) notes.push('noPrep');
  }
  if (!version && last) version = food.preps.find((p) => p.id === last.id);
  if (!version) {
    const usual = food.cat === 'eggs' || food.preps[0].prep === 'dry' ? food.preps.find((p) => p.prep === 'boiled' || p.prep === 'boiledoil') : null;
    version = usual || food.preps[0];
    if (!said && prepMatters(food)) notes.push('whichPrep');
  }

  const amount = item.number ?? 1;
  const direct = { g: 1, ml: 1, kg: 1000, liter: 1000 }[item.unit];
  if (direct) {
    if (item.number === null && direct === 1) notes.push('noAmount');
    return { food, version, choices, amount: item.number === null && direct === 1 ? 100 : amount * direct, unit: null, notes };
  }
  if (item.number === null && !item.unit && !item.size) {
    notes.push('noAmount');
    if (last) {
      const same = version.units.find((u) => u[0] === last.unit[0]);
      return { food, version, choices, amount: same ? last.amount : last.grams, unit: same || null, notes };
    }
  }
  const wanted = [item.size, item.unit || 'unit'].filter(Boolean).join(' ');
  const wantedNames = [...(UNIT_NAMES[wanted] || UNIT_NAMES[item.unit || 'unit'])];
  if (food.cat === 'drinks' && !item.unit) wantedNames.push('פחית', 'כוס', 'כוס ליין');
  const pick = (v) => wantedNames.map((name) => v.units.find((u) => u[0] === name)).find(Boolean);
  let unit = pick(version);
  if (!unit) {
    unit = food.preps.map(pick).find(Boolean);
    if (unit) notes.push('otherUnit');
  }
  // "150 אנטריקוט": a big number without a unit means grams
  if (!item.unit && !item.size && item.number >= 20 && (!unit || unit[2] * item.number > 600)) {
    return { food, version, choices, amount: item.number, unit: null, notes: notes.filter((n) => n !== 'otherUnit') };
  }
  if (!unit) {
    if (!notes.includes('noAmount')) notes.push('noUnit');
    return { food, version, choices, amount: 100, unit: null, notes };
  }
  return { food, version, choices, amount, unit, notes };
}

if (typeof module !== 'undefined') module.exports = { words, plain, stem, buildNames, understand, resolve, prepMatters };
