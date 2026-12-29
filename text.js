// All the text in both languages: [Hebrew, English]
const TEXT = {
  diary: ['יומן', 'Diary'], nutrients: ['ערכים', 'Nutrients'], add: ['הוספה', 'Add'], weightTab: ['משקל', 'Weight'], profile: ['פרופיל', 'Profile'],
  breakfast: ['ארוחת בוקר', 'Breakfast'], lunch: ['צהריים', 'Lunch'], dinner: ['ערב', 'Dinner'], snack: ['נשנוש', 'Snack'],
  back: ['חזרה', 'Go back'], today: ['היום', 'Today'], yesterday: ['אתמול', 'Yesterday'], prevDay: ['היום הקודם', 'Previous day'], nextDay: ['היום הבא', 'Next day'],
  search: ['חיפוש מזון', 'Search food'], amount: ['כמות', 'Amount'], unit: ['יחידה', 'Unit'], grams: ['גרם', 'grams'], g: ['גרם', 'g'], meal: ['ארוחה', 'Meal'],
  save: ['שמירה', 'Save'], remove: ['הסרה', 'Remove'], undo: ['ביטול', 'Undo'], edit: ['עריכה', 'Edit'], added: ['נוסף', 'Added'], removed: ['הוסר', 'Removed'], saved: ['נשמר', 'Saved'],
  own: ['מזון משלי', 'My own food'], scan: ['ברקוד', 'Barcode'], voice: ['הקלטה', 'Voice'], history: ['היסטוריה', 'History'], favorites: ['מועדפים', 'Favorites'], mine: ['המזונות שלי', 'My foods'],
  historyTitle: ['נרשמו לאחרונה', 'Recently logged'], historyEmpty: ['מזונות שיירשמו ביומן יופיעו כאן, עם אותה כמות', 'Foods you log will show up here with the same amount'],
  favEmpty: ['אין עדיין מועדפים. לחיצה על הכוכב במסך המזון מוסיפה לכאן', 'No favorites yet. Tap the star on a food to add it here'],
  mineEmpty: ['כאן יופיעו מזונות שנוספו ידנית או בסריקת ברקוד', 'Foods you add by hand or by barcode show up here'], nothing: ['לא נמצאו תוצאות', 'Nothing found'],
  addFood: ['הוספת מזון', 'Add food'], addSame: ['הוספה באותה כמות', 'Add the same amount'], copyYesterday: ['העתקה מאתמול', 'Copy from yesterday'], emptyMeal: ['עדיין ריק', 'Nothing yet'],
  left: ['נשארו', 'left'], over: ['מעל היעד', 'over'], eaten: ['נאכלו', 'eaten'], outOf: ['מתוך', 'of'],
  fillProfile: ['כדי לקבל יעדים יומיים צריך למלא פרופיל', 'Fill in your profile to get daily targets'], toProfile: ['למילוי הפרופיל', 'Fill in profile'],
  prep: ['אופן הכנה', 'How is it prepared?'], weighRaw: ['הערכים לפי משקל לפני הבישול', 'Values are for the weight before cooking'], weighCooked: ['הערכים לפי משקל אחרי הבישול', 'Values are for the weight after cooking'],
  oil: ['שמן שנוסף בבישול (שמן זית)', 'Oil added while cooking (olive oil)'], oil0: ['ללא', 'None'], oil1: ['כפית', '1 teaspoon'], oil2: ['כף', '1 tablespoon'],
  allValues: ['כל הערכים', 'All values'], source: ['מקור', 'Source'], srcIL: ['משרד הבריאות', 'Israeli Ministry of Health'], srcUS: ['משרד החקלאות האמריקאי', 'USDA'], srcOFF: ['Open Food Facts', 'Open Food Facts'], srcMine: ['הוזן ידנית', 'Entered by hand'],
  saveChanges: ['שמירת שינויים', 'Save changes'], addToDiary: ['הוספה ליומן', 'Add to diary'], less: ['פחות', 'Less'], more: ['יותר', 'More'],
  name: ['שם', 'Name'], per100: ['ערכים ל-100 גרם', 'Values per 100 g'], unitG: ['משקל יחידה אחת בגרם (לא חובה)', 'Grams in one unit (optional)'], moreValues: ['עוד ערכים (לא חובה)', 'More values (optional)'],
  needName: ['צריך שם וקלוריות', 'A name and calories are needed'], editOwn: ['עריכת מזון', 'Edit food'], newOwn: ['מזון חדש', 'New food'],
  code: ['או הקלדת מספר ברקוד', 'Or type the barcode number'], find: ['חיפוש', 'Find'], notFound: ['המוצר לא נמצא במאגר', 'This product is not in the database'], addIt: ['הוספה ידנית', 'Add it by hand'],
  noNet: ['אין חיבור למאגר', 'Could not reach the database'], noCamera: ['אין גישה למצלמה', 'Camera is not available'], loading: ['טוען…', 'Loading…'],
  voiceTitle: ['הוספה בדיבור', 'Add by voice'], tapToTalk: ['לחיצה ודיבור', 'Tap and speak'], listening: ['מקשיב… לחיצה לסיום', 'Listening… tap to finish'],
  voiceExample: ['למשל: 150 גרם אנטריקוט, קיווי בינוני ו-2 תפוחי אדמה בינוניים עם 4 אגוזי מלך', 'For example: 150 grams entrecote, a medium kiwi and 2 medium potatoes with 4 walnuts'],
  voiceText: ['מה אכלת?', 'What did you eat?'], recognize: ['זיהוי המאכלים', 'Find the foods'],
  voiceBlocked: ['ההקלטה לא זמינה כאן. אפשר ללחוץ על תיבת הטקסט, ואז על המיקרופון שבמקלדת של הטלפון', 'Recording is not available here. Tap the text box, then the microphone on the phone keyboard'],
  notHeard: ['לא נשמע דיבור. אפשר לנסות שוב', 'No speech was heard. Try again'], foundFoods: ['המאכלים שזוהו', 'Foods found'], noneFound: ['לא זוהו מאכלים בטקסט', 'No foods were found in the text'],
  notRecognized: ['מילים שלא זוהו', 'Words not recognized'], addAll: ['הוספת הכול', 'Add all'],
  whichPrep: ['נא או מבושל? כדאי לבדוק', 'Raw or cooked? Please check'], noPrep: ['אין נתונים לאופן ההכנה שנאמר', 'No data for the cooking method you said'],
  noAmount: ['לא נאמרה כמות', 'No amount was said'], noUnit: ['אין משקל ליחידה הזאת, צריך לבדוק את הגרמים', 'No weight for this unit, please check the grams'], otherUnit: ['משקל היחידה נלקח מאופן הכנה אחר', 'Unit weight is from another cooking method'],
  day: ['יום', 'Day'], week: ['ממוצע 7 ימים', '7-day average'], daysLogged: ['ימים שנרשם בהם אוכל', 'days with food logged'], noDays: ['אין נתונים בתקופה הזאת', 'No data for this period'],
  macros: ['אנרגיה ואבות מזון', 'Energy and macros'], vitamins: ['ויטמינים', 'Vitamins'], minerals: ['מינרלים', 'Minerals'], ofDaily: ['אחוז מהכמות היומית המומלצת', 'Percent of the daily recommended amount'],
  missing: ['לחלק מהמזונות אין נתון, ולכן הכמות האמיתית יכולה להיות גבוהה יותר', 'Some foods have no data for this, so the real amount may be higher'],
  sodiumNote: ['נתרן: מעל 100% הוא יותר מהמומלץ', 'Sodium: above 100% is more than recommended'],
  weight: ['משקל (ק"ג)', 'Weight (kg)'], logWeight: ['רישום משקל', 'Log weight'], kg: ['ק"ג', 'kg'], weighIns: ['שקילות', 'Weigh-ins'], weekly: ['ממוצע שבועי', 'Weekly average'], noWeights: ['אחרי שתי שקילות יופיע כאן גרף', 'A graph shows up here after two weigh-ins'],
  perWeek: ['ק"ג בשבוע', 'kg per week'], trend: ['קצב השינוי ב-3 השבועות האחרונים', 'Change over the last 3 weeks'], needTwoWeeks: ['נדרשות לפחות 4 שקילות על פני שבועיים כדי לחשב קצב', 'At least 4 weigh-ins over 2 weeks are needed to work out a trend'],
  noLower: ['הקצב איטי מהמטרה, אבל לא מומלץ להוריד עוד את הקלוריות בלי רופא או דיאטן', 'Progress is slower than your goal, but eating less than this is not recommended without a doctor or dietitian'],
  onTrack: ['הקצב מתאים למטרה', 'This matches your goal'], suggest: ['הקצב לא תואם למטרה. היעד המוצע לפי הקצב', 'This does not match your goal. Suggested target based on the trend'], suggestNote: ['נכון רק אם האכילה בפועל הייתה קרובה ליעד', 'Only correct if you actually ate close to your target'], useIt: ['עדכון היעד', 'Use this target'],
  sex: ['מין', 'Sex'], male: ['זכר', 'Male'], female: ['נקבה', 'Female'], age: ['גיל', 'Age'], height: ['גובה (ס"מ)', 'Height (cm)'], activity: ['רמת פעילות', 'Activity level'],
  act1: ['יושבני', 'Sedentary'], act2: ['קלה', 'Light'], act3: ['בינונית', 'Moderate'], act4: ['גבוהה', 'High'], goal: ['מטרה', 'Goal'], lose: ['ירידה', 'Lose'], keep: ['שמירה', 'Maintain'], gain: ['עלייה', 'Gain'],
  goalWeight: ['משקל יעד (ק"ג)', 'Goal weight (kg)'], proteinBase: ['חלבון: 1.6 גרם לכל ק"ג של', 'Protein: 1.6 g per kg of'], current: ['משקל נוכחי', 'Current weight'], goalW: ['משקל יעד', 'Goal weight'],
  myKcal: ['קלוריות ביום (ריק = חישוב אוטומטי)', 'Daily calories (empty = automatic)'], targets: ['יעדים יומיים', 'Daily targets'], about: ['פרטים', 'About you'],
  tooLow: ['היעד נמוך מ-{x} קלוריות ביום. לא מומלץ לרדת מתחת לזה בלי ליווי של רופא או דיאטן', 'This target is below {x} calories a day. Going lower is not recommended without a doctor or dietitian'],
  backup: ['גיבוי', 'Backup'], backupNote: ['כל הנתונים שמורים רק בטלפון הזה', 'All your data is kept only on this phone'], exportIt: ['שמירת גיבוי', 'Save a backup'], importIt: ['שחזור מגיבוי', 'Restore a backup'],
  importAsk: ['השחזור יחליף את כל הנתונים הקיימים באפליקציה. להמשיך?', 'Restoring replaces everything now in the app. Continue?'], importBad: ['הקובץ אינו גיבוי של האפליקציה', 'This file is not a backup of this app'], importDone: ['הנתונים שוחזרו', 'Your data was restored'],
  full: ['אין מקום לשמירה בטלפון', 'No storage space left on the phone'], language: ['שפה', 'Language'], removeAsk: ['להסיר?', 'Remove this?'],
  reminders: ['תזכורות', 'Reminders'], remindersNote: ['תזכורת כשלא הגעת לאחוז שנקבע מהיעד', 'A reminder when you are below a chosen percent of a goal'], remindAt: ['שעת התזכורת', 'Reminder time'], remindMe: ['תזכורת אם לא הגעתי ל-', 'remind me if I am below'], ofGoal: ['מהיעד', 'of the goal'],
  addRule: ['הוספת תזכורת', 'Add a reminder'], noRules: ['אין תזכורות', 'No reminders'], below: ['עדיין מתחת לאחוז שנקבע', 'Still below the percent you chose'],
  push: ['התראות בטלפון', 'Phone notifications'], pushNote: ['ההתראות מגיעות גם כשהאפליקציה סגורה. פעם בשבוע הן כוללות גם ערכים שנמוכים כבר כמה שבועות. צריך הגדרה חד-פעמית', 'Notifications arrive even when the app is closed. Once a week they also list nutrients that have been low for weeks. This needs a one-time setup'],
  pushOn: ['הפעלת התראות', 'Turn on notifications'], pushHome: ['באייפון זה עובד רק מהאפליקציה שבמסך הבית, מגרסת iOS 16.4', 'On iPhone this works only from the Home Screen app, on iOS 16.4 or newer'], pushDenied: ['אין אישור להתראות. אפשר לשנות בהגדרות הטלפון', 'Notifications are not allowed. You can change this in the phone settings'],
  pushFailed: ['ההפעלה לא הצליחה', 'Turning on did not work'], pushStep1: ['1. העתקת הקוד', '1. Copy the code'], pushStep2: ['2. פתיחת GitHub ויצירת סוד בשם PUSH עם הקוד הזה', '2. Open GitHub and create a secret named PUSH with this code'], copy: ['העתקה', 'Copy'], copied: ['הועתק', 'Copied'], openGithub: ['פתיחת GitHub', 'Open GitHub'],
  tapForIdeas: ['לחיצה על ויטמין או מינרל מציגה מזונות שעשירים בו', 'Tap a vitamin or mineral to see foods that are high in it'],
  ideas: ['רעיונות', 'Ideas'], ideasTitle: ['רעיונות למזונות', 'Food ideas'], foodsWith: ['מזונות עם הרבה ', 'Foods high in '], helps: ['תורם ל:', 'Helps with'],
  ideasNote: ['אחוז מהיעד היומי במנה רגילה, מהגבוה לנמוך', 'Percent of the daily goal in a usual portion, highest first'], ideasNoGoal: ['הכמות במנה רגילה, מהגבוה לנמוך', 'The amount in a usual portion, highest first'],
  overLimit: ['מנה אחת עוברת את המרב ליום. לא לאכול בקביעות', 'One portion is over the daily maximum. Not for regular eating'],
  pros: ['יתרונות', 'Advantages'], cons: ['חסרונות', 'Disadvantages'], morePros: ['עוד יתרונות', 'More advantages'], richIn: ['עשיר ב', 'Rich in '], highIn: ['הרבה ', 'High in '],
  ofDailyIn: ['אחוז מהכמות היומית המומלצת, ב-{x} גרם', 'Percent of the daily recommended amount, in {x}\u00a0g'],
  goodFat: ['שומנים טובים', 'Good fats'], goodFatText: ['רוב השומן בלתי רווי. החלפה של שומן רווי בשומן כזה עוזרת לשמור על כולסטרול תקין', 'Most of the fat is unsaturated. Eating it instead of saturated fat helps keep cholesterol normal'],
  satfatText: ['מעלה את הכולסטרול "הרע" (LDL)', 'Raises "bad" (LDL) cholesterol'], sodiumText: ['כמות גדולה של נתרן מעלה את לחץ הדם', 'A lot of sodium raises blood pressure'], saltAdded: ['הערך כולל מלח שנוסף בבישול', 'The value includes salt added while cooking'],
  healthSources: ['הסף לחסרונות: הסימון האדום של משרד הבריאות. התרומה לגוף: טענות שאושרו באיחוד האירופי', 'Limits for disadvantages: the red label of the Israeli Ministry of Health. What nutrients help with: claims approved in the EU'],
  longLow: ['צריכה נמוכה לאורך זמן', 'Low for a long time'], longLowNote: ['ממוצע של {x} ימים מלאים ב-4 השבועות האחרונים', 'Average of {x} full days in the last 4 weeks'],
  yourAverage: ['הממוצע שלך ביום:', 'Your daily average:'], needAverage: ['הצורך הממוצע:', 'average need:'], canCause: ['מחסור ממושך יכול לגרום ל:', 'A long deficiency can cause'],
  sunNote: ['הגוף מייצר אותו גם מהשמש, וזה לא נספר ביומן.', 'The body also makes it from sunlight, which the diary does not count.'],
  longLowTest: ['זו צריכה נמוכה לפי היומן, לא אבחנה. תוספים נספרים רק אם נרשמו ביומן. אפשר לברר עם רופא בבדיקת דם', 'This is low intake in the diary, not a diagnosis. Supplements count only if they are logged in the diary. A doctor can check it with a blood test'],
  meals: ['ארוחות שמורות', 'Saved meals'], saveMeal: ['שמירה כארוחה', 'Save as a meal'], newMeal: ['ארוחה חדשה', 'New saved meal'], editMeal: ['עריכת ארוחה', 'Edit meal'], mealName: ['שם הארוחה', 'Meal name'],
  mealExample: ['למשל: ארוחת הבוקר שלי', 'For example: my breakfast'], needMealName: ['צריך שם לארוחה', 'The meal needs a name'], mealExists: ['כבר יש ארוחה בשם הזה. להחליף אותה?', 'There is already a meal with this name. Replace it?'],
  mealsEmpty: ['אין עדיין ארוחות שמורות. ביומן, מתחת לארוחה עם שני מאכלים או יותר, יש כפתור "שמירה כארוחה"', 'No saved meals yet. In the diary, a meal with two or more foods has a "Save as a meal" button'],
  addMeal: ['הוספת כל הארוחה', 'Add the whole meal'], mealFoods: ['המאכלים בארוחה', 'Foods in this meal'],
  supp: ['תוספי תזונה', 'Supplements'], newSupp: ['תוסף חדש', 'New supplement'], editSupp: ['עריכת תוסף', 'Edit supplement'], suppAdd: ['הוספת תוסף', 'Add a supplement'],
  suppEmpty: ['כאן מוסיפים תוסף פעם אחת, ואחר כך רושמים אותו בלחיצה', 'Add a supplement here once, then log it with one tap'], suppPowder: ['אבקת חלבון נמצאת ברשימת המזונות, עם יחידה של סקופ', 'Protein powder is in the food list, with a scoop as its unit'],
  suppName: ['שם (לא חובה)', 'Name (optional)'], suppForm: ['צורה', 'Form'], suppInside: ['מה יש בו?', 'What is in it?'], suppOne: ['הכמות ביחידה אחת, לפי התווית', 'The amount in one unit, from the label'],
  suppPure: ['במגנזיום, סידן, ברזל ואבץ: הכמות של המינרל עצמו, לא של כל התרכובת', 'For magnesium, calcium, iron and zinc: the amount of the mineral itself, not of the whole compound'],
  needDose: ['צריך לבחור לפחות ויטמין או מינרל אחד ולרשום כמות', 'Choose at least one vitamin or mineral and enter its amount'], emptySupp: ['לא נרשמו תוספים', 'No supplements logged'],
  backupDue: ['לא נשמר גיבוי כבר חודש', 'No backup for a month'], backupWhy: ['היומן שמור רק בטלפון הזה. אם האפליקציה תימחק, הוא יימחק איתה', 'Your diary is only on this phone. If the app is deleted, the diary is deleted with it'], later: ['בעוד שבוע', 'In a week'], lastBackup: ['הגיבוי האחרון', 'Last backup'],
  pickGrams: ['או בחירת משקל מרשימה', 'Or pick a weight from a list'], choose: ['בחירה', 'Choose'],
  pushAgain: ['אחרי שינוי של השעה צריך להעתיק שוב ולעדכן את הסוד', 'After changing the time, copy again and update the secret'], pushPrivate: ['הקוד פרטי. אין לשתף אותו', 'The code is private. Do not share it'], pushTest: ['התראת בדיקה', 'Test notification']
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
const GROUPS = {
  macros: ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'satfat', 'cholesterol'],
  vitamins: ['vitA', 'vitC', 'vitD', 'vitE', 'vitK', 'b1', 'b2', 'b3', 'b6', 'folate', 'b12', 'choline'],
  minerals: ['calcium', 'iron', 'magnesium', 'phosphorus', 'potassium', 'zinc', 'copper', 'selenium', 'sodium']
};
const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];
const SECTIONS = [...MEALS, 'supp'];      // the parts of the diary. 'supp' = supplements

// Cooking methods
const PREPS = {
  raw: ['נא', 'Raw'], dry: ['יבש', 'Dry'], boiled: ['מבושל', 'Boiled'], boiledoil: ['מבושל עם שמן', 'Cooked with oil'], steamed: ['מאודה', 'Steamed'], stewed: ['תבשיל', 'Stewed'],
  baked: ['אפוי', 'Baked'], bakedoil: ['אפוי עם שמן', 'Baked with oil'], roasted: ['צלוי', 'Roasted'], grilled: ['בגריל', 'Grilled'], fried: ['מטוגן', 'Fried'], dryfried: ['מטוגן ללא שמן', 'Fried without oil'],
  breaded: ['מטוגן בציפוי', 'Breaded and fried'], toasted: ['קלוי', 'Toasted'], canned: ['משומר', 'Canned'], cannedoil: ['משומר בשמן', 'Canned in oil'], dried: ['מיובש', 'Dried'],
  smoked: ['מעושן', 'Smoked'], pickled: ['כבוש', 'Pickled'], frozen: ['קפוא', 'Frozen'], soft: ['רך', 'Soft-boiled'], poached: ['עלום', 'Poached'], plain: ['', '']
};
const FRESH = ['טרי', 'Fresh'];
const NOT_TOASTED = ['לא קלוי', 'Not toasted'];

const CATEGORIES = {
  poultry: ['עוף והודו', 'Chicken & turkey'], meat: ['בקר וטלה', 'Beef & lamb'], fish: ['דגים', 'Fish'], eggs: ['ביצים', 'Eggs'], dairy: ['חלב וגבינות', 'Dairy'],
  vegetables: ['ירקות', 'Vegetables'], fruit: ['פירות', 'Fruit'], grains: ['דגנים ולחם', 'Grains & bread'], legumes: ['קטניות', 'Legumes'], nuts: ['אגוזים וזרעים', 'Nuts & seeds'],
  oils: ['שמנים', 'Oils'], pantry: ['מזווה', 'Pantry'], drinks: ['משקאות', 'Drinks']
};
