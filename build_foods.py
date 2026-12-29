# Builds foods.js from the Israeli Ministry of Health food database (Tzameret, data.gov.il).
# Run: python3 build_foods.py
import json
import urllib.request

API = 'https://data.gov.il/api/3/action/datastore_search?limit=60000&resource_id='
FOODS_ID = 'c3cb0630-0650-46c1-a068-82d575c094b2'
WEIGHTS_ID = '755d28c0-75f7-40e1-9c8c-ecdd106f9b2d'
UNITS_ID = '98fb46fe-e8de-4067-94d2-b0a8ea4269da'

# code | Hebrew name | English name
LIST = """
1561|ביצה|Egg
1574|חלבון ביצה|Egg white
15|חלב 3%|Milk 3%
25|חלב 1%|Milk 1%
500|קוטג' 3%|Cottage cheese 3%
494|קוטג' 5%|Cottage cheese 5%
532|גבינה לבנה 5%|White cheese 5%
431|גבינה צהובה 22%|Yellow cheese 22%
8609|גבינה צהובה 15%|Yellow cheese 15%
436|גבינה בולגרית 16%|Bulgarian cheese 16%
450|גבינה צפתית 5%|Tzfatit cheese 5%
8607|מוצרלה 20%|Mozzarella 20%
62|יוגורט 3%|Yogurt 3%
285|שמנת חמוצה 15%|Sour cream 15%
4388|חמאה|Butter
811|חזה עוף אפוי|Chicken breast, baked
8186|ירך עוף צלויה|Chicken thigh, roasted
944|חזה הודו מבושל|Turkey breast, cooked
1478|בשר בקר טחון מבושל|Ground beef, cooked
600|אנטריקוט לא מבושל|Entrecote, raw
605|סינטה לא מבושלת|Sirloin, raw
1047|כבד בקר מאודה|Beef liver, steamed
1053|כבד עוף מאודה|Chicken liver, steamed
1298|סלמון אפוי|Salmon, baked
1360|טונה במים|Tuna in water
8260|אמנון אפוי|Tilapia, baked
9691|דניס מבושל|Sea bream, cooked
1206|בקלה מבושל|Cod, cooked
1322|סרדינים בשמן|Sardines in oil
1240|מקרל משומר|Mackerel, canned
3612|ברוקולי טרי|Broccoli, raw
8215|ברוקולי מבושל|Broccoli, cooked
3590|תרד טרי|Spinach, raw
3594|תרד מבושל|Spinach, cooked
3663|עגבניה|Tomato
3793|מלפפון|Cucumber
3626|גזר|Carrot
3839|פלפל אדום|Red pepper
3837|פלפל ירוק|Green pepper
3820|בצל|Onion
3798|שום|Garlic
3809|חסה|Lettuce
3767|כרוב לבן|White cabbage
3774|כרוב אדום|Red cabbage
3776|כרובית|Cauliflower
8222|קייל|Kale
3848|קישוא|Zucchini
3794|חציל|Eggplant
9437|דלעת|Pumpkin
3660|בטטה מבושלת|Sweet potato, cooked
3459|תפוח אדמה מבושל|Potato, boiled
3812|פטריות|Mushrooms
3964|תירס משומר|Sweet corn, canned
4022|אפונה ירוקה מבושלת|Green peas, cooked
3918|שעועית ירוקה מבושלת|Green beans, cooked
3762|סלק|Beetroot
3823|פטרוזיליה|Parsley
3782|סלרי|Celery
3201|תפוח עץ|Apple
3225|בננה|Banana
3120|תפוז|Orange
3127|קלמנטינה|Clementine
3106|אשכולית|Grapefruit
3115|לימון|Lemon
3322|אבטיח|Watermelon
3228|מלון|Melon
3250|ענבים|Grapes
3339|תות שדה|Strawberries
3327|אוכמניות|Blueberries
3223|אבוקדו|Avocado
3283|אגס|Pear
3276|אפרסק|Peach
3263|מנגו|Mango
3294|אננס|Pineapple
3255|קיווי|Kiwi
8213|תמר מג'הול|Medjool date
3308|רימון|Pomegranate
3301|שזיף|Plum
3216|משמש|Apricot
3292|אפרסמון|Persimmon
2727|אורז מלא מבושל|Brown rice, cooked
8554|אורז לבן מבושל|White rice, cooked
2659|פסטה מחיטה מלאה מבושלת|Whole wheat pasta, cooked
2773|קינואה מבושלת|Quinoa, cooked
9550|בורגול מבושל|Bulgur, cooked
8199|שיבולת שועל|Oats, dry
8348|לחם מחיטה מלאה|Whole wheat bread
2062|לחם אחיד|Standard bread
1955|פיתה|Pita
1669|עדשים מבושלות|Lentils, cooked
1653|חומוס גרגירים מבושל|Chickpeas, cooked
1646|סלט חומוס עם טחינה|Hummus with tahini
1898|טחינה גולמית|Raw tahini
10141|טופו|Tofu, firm
1815|שקדים|Almonds
1854|אגוזי מלך|Walnuts
1828|אגוזי קשיו|Cashews
8263|בוטנים|Peanuts
1858|חמאת בוטנים|Peanut butter
1873|גרעיני חמניות|Sunflower seeds
9440|זרעי צ'יה|Chia seeds
1899|זרעי פשתן|Flax seeds
4443|שמן זית|Olive oil
4282|זיתים שחורים|Black olives
4544|דבש|Honey
8810|שוקולד מריר 70-85%|Dark chocolate 70-85%
"""

# our key: database column
NUTRIENTS = {
    'kcal': 'food_energy', 'protein': 'protein', 'carbs': 'carbohydrates', 'fat': 'total_fat',
    'fiber': 'total_dietary_fiber', 'sugar': 'total_sugars', 'satfat': 'saturated_fat',
    'cholesterol': 'cholesterol', 'sodium': 'sodium', 'calcium': 'calcium', 'iron': 'iron',
    'magnesium': 'magnesium', 'phosphorus': 'phosphorus', 'potassium': 'potassium', 'zinc': 'zinc',
    'copper': 'copper', 'selenium': 'selenium', 'vitA': 'vitamin_a_re', 'vitC': 'vitamin_c',
    'vitD': 'vitamin_d', 'vitE': 'vitamin_e', 'vitK': 'vitamin_k', 'b1': 'thiamin', 'b2': 'riboflavin',
    'b3': 'niacin', 'b6': 'vitamin_b6', 'folate': 'folate', 'b12': 'vitamin_b12', 'choline': 'choline',
}


def records(resource_id):
    with urllib.request.urlopen(API + resource_id, timeout=120) as reply:
        return json.load(reply)['result']['records']


foods = {str(r['Code']): r for r in records(FOODS_ID)}
unit_names = {r['smlmida']: ' '.join(r['shmmida'].split()) for r in records(UNITS_ID)}
weights = records(WEIGHTS_ID)

# English names for the unit words in the database
ENGLISH = {
    'יחידה': 'unit', 'יחידה קטנה מאד': 'very small unit', 'יחידה קטנה': 'small unit',
    'יחידה בינונית': 'medium unit', 'יחידה גדולה': 'large unit', 'יחידה גדולה מאד': 'very large unit',
    'כוס': 'cup', 'כוס קוביות': 'cup, cubes', 'כוס פרוסות': 'cup, sliced', 'כוס קצוץ': 'cup, chopped',
    'כוס מעוך': 'cup, mashed', 'כף': 'tablespoon', 'כפית': 'teaspoon', 'פרוסה': 'slice',
    'פרוסה דקה': 'thin slice', 'פרוסה בינונית': 'medium slice', 'פרוסה עבה': 'thick slice',
    'גביע': 'tub', 'מנה': 'serving', 'מנה קטנה': 'small serving', 'מנה בינונית': 'medium serving',
    'מנה גדולה': 'large serving', 'קופסה': 'can/box', 'אריזה אישית': 'single pack', 'פיתה': 'pita',
    'חופן': 'handful', 'עלה': 'leaf', 'גבעול': 'stalk', 'שן': 'clove', 'פרח': 'floret',
    'ראש': 'head', 'קלח': 'cob', 'פלח': 'wedge', 'פילה קטן': 'small fillet',
    'פילה בינוני': 'medium fillet', 'פילה גדול': 'large fillet',
}

result = []
for line in LIST.strip().split('\n'):
    code, he, en = line.split('|')
    row = foods[code]
    n = {key: row[column] for key, column in NUTRIENTS.items() if row[column] not in (None, '')}
    units = []
    for w in weights:
        if w['mmitzrach'] != code:
            continue
        unit = unit_names.get(int(w['mida']), unit_names.get(w['mida']))
        # grams and kilograms are left out: the app already has grams
        if unit in ENGLISH:
            units.append({'he': unit, 'en': ENGLISH[unit], 'g': round(float(w['mishkal']), 1)})
    result.append({'id': 't' + code, 'he': he, 'en': en, 'source': row['shmmitzrach'], 'n': n, 'units': units})

with open('foods.js', 'w', encoding='utf-8') as out:
    out.write('// Values per 100 g. Source: Israeli Ministry of Health food database (data.gov.il)\n')
    out.write('const FOODS = [\n' + ',\n'.join(json.dumps(f, ensure_ascii=False) for f in result) + '\n];\n')
print(len(result), 'foods')
