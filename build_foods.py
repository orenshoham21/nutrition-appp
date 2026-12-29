# Builds foods.js from foods_list.txt and two official databases:
#   1. The Israeli Ministry of Health food database (Tzameret, data.gov.il)
#   2. USDA FoodData Central, SR Legacy (used where the Israeli database has no such cooked version)
# Unit weights that are missing there come from EXTRA_UNITS below
# Run: python3 build_foods.py [folder to keep the downloads in]
import io
import json
import os
import sys
import urllib.request
import zipfile

API = 'https://data.gov.il/api/3/action/datastore_search?limit=60000&resource_id='
USDA = 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip'
CACHE = sys.argv[1] if len(sys.argv) > 1 else 'downloads'

# our key: (column in the Israeli database, nutrient number in the USDA database)
NUTRIENTS = {
    'kcal': ('food_energy', '208'), 'protein': ('protein', '203'), 'carbs': ('carbohydrates', '205'),
    'fat': ('total_fat', '204'), 'fiber': ('total_dietary_fiber', '291'), 'sugar': ('total_sugars', '269'),
    'satfat': ('saturated_fat', '606'), 'cholesterol': ('cholesterol', '601'), 'sodium': ('sodium', '307'),
    'calcium': ('calcium', '301'), 'iron': ('iron', '303'), 'magnesium': ('magnesium', '304'),
    'phosphorus': ('phosphorus', '305'), 'potassium': ('potassium', '306'), 'zinc': ('zinc', '309'),
    'copper': ('copper', '312'), 'selenium': ('selenium', '317'), 'vitA': ('vitamin_a_re', '320'),
    'vitC': ('vitamin_c', '401'), 'vitD': ('vitamin_d', '328'), 'vitE': ('vitamin_e', '323'),
    'vitK': ('vitamin_k', '430'), 'b1': ('thiamin', '404'), 'b2': ('riboflavin', '405'),
    'b3': ('niacin', '406'), 'b6': ('vitamin_b6', '415'), 'folate': ('folate', '417'),
    'b12': ('vitamin_b12', '418'), 'choline': ('choline', '421'),
}

# English names for the unit words in the Israeli database. Units that are not here are left out.
UNITS = {
    'יחידה': 'unit', 'יחידה קטנה מאד': 'very small unit', 'יחידה קטנה': 'small unit',
    'יחידה בינונית': 'medium unit', 'יחידה גדולה': 'large unit', 'יחידה גדולה מאד': 'very large unit',
    'כוס': 'cup', 'כוס קוביות': 'cup, cubes', 'כוס פרוסות': 'cup, sliced', 'כוס קצוץ': 'cup, chopped',
    'כוס מעוך': 'cup, mashed', 'כף': 'tablespoon', 'כפית': 'teaspoon', 'פרוסה': 'slice',
    'פרוסה דקה': 'thin slice', 'פרוסה בינונית': 'medium slice', 'פרוסה עבה': 'thick slice',
    'גביע': 'tub', 'גביע קטן': 'small tub', 'מנה': 'serving', 'מנה קטנה': 'small serving',
    'מנה בינונית': 'medium serving', 'מנה גדולה': 'large serving', 'קופסה': 'can/box',
    'אריזה אישית': 'single pack', 'פחית': 'can', 'כוס ליין': 'wine glass', 'פיתה': 'pita',
    'לחמניה': 'roll', 'חופן': 'handful', 'עלה': 'leaf', 'גבעול': 'stalk', 'שן': 'clove', 'פרח': 'floret',
    'ראש': 'head', 'קלח': 'cob', 'פלח': 'wedge', 'עיגול/כדור': 'ball', 'ריבוע/ קוביה': 'cube/square',
    'פילה קטן': 'small fillet', 'פילה בינוני': 'medium fillet', 'פילה גדול': 'large fillet',
    'קטן ללא עצם': 'small, boneless', 'בינוני ללא עצם': 'medium, boneless', 'גדול ללא עצם': 'large, boneless',
    'קציצה קטנה': 'small patty', 'קציצה בינונית': 'medium patty', 'קציצה גדולה': 'large patty', 'סקופ': 'scoop',
}

# Grams in one unit, for foods that have no unit weights of their own in the two databases.
# IL + number = that food in the Israeli database, US + number = that food in the USDA database,
# guide = the portion guide of the Ministry of Health (gov.il, food-dish-size)
STEAK = {'יחידה קטנה': 110, 'יחידה בינונית': 150, 'יחידה גדולה': 226}        # IL 610, grilled entrecote
MEAT = {'מנה קטנה': 79, 'מנה בינונית': 175, 'מנה גדולה': 239}                # IL 638 and 709, cooked beef and lamb
VEAL = {'מנה קטנה': 93, 'מנה בינונית': 222, 'מנה גדולה': 416}                # IL 749, cooked veal
GROUND = {'כף': 25, 'קציצה קטנה': 30, 'קציצה בינונית': 60, 'קציצה גדולה': 87}  # IL 1478, 928, 1026, 729 and 675, 733
ORGAN = {'מנה': 100}                                                         # guide
EXTRA_UNITS = {
    'Entrecote (rib eye)': STEAK, 'Sirloin (sinta)': STEAK, 'Beef tenderloin': STEAK, 'Rump (sheitel)': STEAK, 'Picanha': STEAK,
    'Topside (top round)': STEAK, 'Beef shoulder': STEAK, 'Mock tender': STEAK, 'Flank steak': STEAK, 'Skirt steak': STEAK,
    'Silverside (bottom round)': MEAT, 'Silverside tip': MEAT, 'Knuckle (sirloin tip)': MEAT, 'Eye of round': MEAT,
    'Beef neck / chuck': MEAT, 'Brisket': MEAT, 'Beef shank (osso buco)': MEAT,
    'Short ribs (asado)': {'יחידה קטנה': 108, 'יחידה בינונית': 120, 'יחידה גדולה': 152},   # IL 619
    'Ground beef, 5% fat': GROUND, 'Ground beef, 10% fat': GROUND, 'Ground beef, 15% fat': GROUND, 'Ground beef, 20% fat': GROUND,
    'Ground lamb': GROUND, 'Ground chicken': GROUND, 'Ground turkey': GROUND,
    'Beef heart': ORGAN, 'Beef kidney': ORGAN,
    'Veal chops': VEAL, 'Veal shoulder': VEAL, 'Veal shank': VEAL,
    'Veal schnitzel': {'יחידה קטנה': 84, 'יחידה בינונית': 214, 'יחידה גדולה': 333},        # IL 777
    'Lamb chops': {'יחידה קטנה': 120, 'יחידה בינונית': 152, 'יחידה גדולה': 182},           # IL 713
    'Lamb shoulder': MEAT, 'Lamb leg': MEAT, 'Lamb shank': MEAT,
    'Turkey wing': {'יחידה': 224},                                                         # IL 1020
    'Sea bass (lavrak)': {'פילה בינוני': 101},                                             # US 15092
    'Halibut': {'פילה בינוני': 100}, 'Meagre (musar)': {'פילה בינוני': 100}, 'Calamari': {'מנה': 100},  # guide
    'Shrimp': {'raw': {'יחידה קטנה': 5, 'יחידה בינונית': 6, 'יחידה גדולה': 7},             # US 15149
               'boiled': {'יחידה גדולה': 5.5}, 'breaded': {'יחידה גדולה': 7.5}},           # US 15151, 15150
    'Quail egg': {'יחידה': 9},                                                             # US 1140
    'Cottage cheese 1%': {'כף': 40, 'כפית': 12, 'גביע': 250},                              # IL 500 and guide
    'Greek yogurt 0%': {'כף': 20, 'כפית': 8, 'גביע': 170},                                 # US 1256, spoons as in IL 62
    'Greek yogurt 5%': {'כף': 20, 'כפית': 8, 'גביע': 170},
    'Whey protein powder': {'סקופ': 28.7},                                                 # US 14058
    'Yellow pepper': {'יחידה קטנה': 43, 'יחידה בינונית': 109, 'יחידה גדולה': 166, 'כוס קצוץ': 149},  # as red pepper, IL 3839
    'Arugula': {'כוס': 20, 'עלה': 2},                                                      # IL 3811
    'Parsley root': {'יחידה קטנה': 46, 'יחידה בינונית': 62, 'יחידה גדולה': 114},           # as parsnip, IL 8227
    'Amaranth': {'dry': {'כוס': 193}, 'boiled': {'כוס': 246}},                             # US 20001, 20002
    'Bread roll': {'plain': {'יחידה קטנה': 60, 'יחידה גדולה': 120}},                       # guide
    'Tempeh': {'כוס קוביות': 166},                                                         # US 16114
    'Seitan': {'פרוסה': 19, 'מנה': 77},                                                    # IL 1699, guide
    'Chia seeds': {'כף': 10.3, 'כפית': 3.4},                                               # as whole flax seeds, US 12220
    'Hemp seeds': {'כף': 10, 'כפית': 3.3},                                                 # US 12012
    'Cumin': {'כף': 6, 'כפית': 2.1}, 'Black pepper': {'כף': 6.9, 'כפית': 2.3},             # US 2014, 2030
    'Black coffee, no sugar': {'כוס': 240}, 'Oat drink': {'כוס': 240},                     # as tea and soy drink, IL 4838, 1760
}
RAW_WEIGHT = 1.3  # 100 g of cooked meat or fish is about 130 g raw (guide)

# Values in the Israeli database that cannot be right. They are left empty, so the app shows them as missing.
WRONG = {
    '605': 'saturated_fat',   # raw sirloin: 99% of its fat is saturated
    '1307': 'saturated_fat',  # smoked salmon: far more than the same fish raw
    '10117': 'vitamin_d', '10138': 'vitamin_d', '9800': 'vitamin_d', '9634': 'vitamin_d', '1156': 'vitamin_d',  # tilapia: 48-65, but its fillet has 3.1
    '9776': 'selenium', '9116': 'selenium', '9117': 'selenium',  # trout and carp: 7-10 times more than raw
    '1657': 'vitamin_b6',     # canned chickpeas: twice as much as dry ones
    '3781': 'potassium', '1638': 'potassium',  # boiled fennel and soy flakes: much more than before cooking
    '9851': 'calcium',        # seitan: 4 times more than pure wheat gluten
    '8303': 'folate',         # frozen fava beans: 6 times more than fresh
}

os.makedirs(CACHE, exist_ok=True)


def download(name, url):
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        with urllib.request.urlopen(url, timeout=300) as reply, open(path, 'wb') as out:
            out.write(reply.read())
    return path


def israeli_table(name, resource_id):
    with open(download(name, API + resource_id), encoding='utf-8') as f:
        return json.load(f)['result']['records']


israeli = {str(r['Code']): r for r in israeli_table('foods.json', 'c3cb0630-0650-46c1-a068-82d575c094b2')}
unit_names = {str(r['smlmida']): ' '.join(r['shmmida'].split())
              for r in israeli_table('units.json', '98fb46fe-e8de-4067-94d2-b0a8ea4269da')}
unit_weights = {}
for w in israeli_table('names.json', '755d28c0-75f7-40e1-9c8c-ecdd106f9b2d'):
    unit_weights.setdefault(w['mmitzrach'], []).append(w)

with zipfile.ZipFile(download('sr.zip', USDA)) as z:
    usda = {str(f['ndbNumber']): f for f in json.load(io.BytesIO(z.read(z.namelist()[0])))['SRLegacyFoods']}


def variant(prep, code):
    """One cooking method of one food: its values per 100 g, its units and where they came from."""
    if code.startswith('u'):
        row = usda[code[1:]]
        amounts = {x['nutrient']['number']: x.get('amount') for x in row['foodNutrients']}
        if amounts.get('291'):  # USDA counts fibre inside the carbs, the Israeli database does not
            amounts['205'] = max(0, amounts['205'] - amounts['291'])
        values = [amounts.get(number) for _, number in NUTRIENTS.values()]
        return {'id': code, 'prep': prep, 'source': row['description'].split(' (Includes')[0], 'units': [],
                'n': [None if v is None else round(v, 3) for v in values]}
    cherry = code.endswith('c')
    full_id, code = 't' + code, code.rstrip('c')
    row = israeli[code]
    values = [None if WRONG.get(code) == column else row[column] for column, _ in NUTRIENTS.values()]
    units = []
    for w in unit_weights.get(code, []):
        name = unit_names.get(str(w['mida']))
        if name in UNITS and float(w['mishkal']) > 0:
            units.append([name, UNITS[name], round(float(w['mishkal']), 1)])
    if cherry:
        units = [['יחידה', 'unit', u[2]] for u in units if u[0] == 'יחידה קטנה מאד']
    return {'id': full_id, 'prep': prep, 'source': ' '.join(row['shmmitzrach'].split()), 'units': units,
            'n': [None if v in (None, '') else round(float(v), 3) for v in values]}


def add_units(category, en, preps):
    weights = EXTRA_UNITS[en]
    for p in preps:
        by_method = isinstance(next(iter(weights.values())), dict)
        for name, grams in (weights.get(p['prep'], {}) if by_method else weights).items():
            is_raw_meat = p['prep'] == 'raw' and category in ('poultry', 'meat', 'fish') and not by_method
            p['units'].append([name, UNITS[name], float(round(grams * RAW_WEIGHT)) if is_raw_meat else float(grams)])


foods = []
with open('foods_list.txt', encoding='utf-8') as f:
    for line in f:
        if line.startswith('#') or not line.strip():
            continue
        category, he, en, versions = line.strip().split('|')
        preps = [variant(*v.strip().split('=')) for v in versions.split(',')]
        if en in EXTRA_UNITS:
            add_units(category, en, preps)
        foods.append({'id': preps[0]['id'], 'cat': category, 'he': he, 'en': en, 'preps': preps})

with open('foods.js', 'w', encoding='utf-8') as out:
    out.write('// Made by build_foods.py. Values per 100 g, in the order of FOOD_COLUMNS.\n')
    out.write('// Ids: t = Israeli Ministry of Health database (data.gov.il), u = USDA SR Legacy\n')
    out.write('const FOOD_COLUMNS = ' + json.dumps(list(NUTRIENTS)) + ';\n')
    lines = [json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in foods]
    out.write('const FOODS = [\n' + ',\n'.join(lines) + '\n];\n')
print(len(foods), 'foods,', sum(len(f['preps']) for f in foods), 'versions')
print('No units:', [f['en'] for f in foods if not any(p['units'] for p in f['preps'])], '| not used:', set(EXTRA_UNITS) - {f['en'] for f in foods})
