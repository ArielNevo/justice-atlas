/**
 * Justice Atlas — שכבת הסיפור (עריכתי)
 *
 * הזכויות שהמשרד שומר עליהן, השיוך של כל יחידה לזכות, מבנה המשרד לניווט בזום,
 * מנהלי היחידות וכיווני הפעולה בתחום הנתונים והבינה המלאכותית.
 * זה סיווג עריכתי שנבנה מייעוד היחידות בכרטיסיות, ומוצג באפליקציה ככזה.
 * המבנה הארגוני מבוסס על תרשים המבנה של המשרד (2023), מעודכן ליחידות שבכרטיסיות:
 * השר בראש; המנהל הכללי אחראי על כל יחידות המשרד, כולל הפרקליטות וייעוץ וחקיקה; לצידו שתי יחידות עצמאיות.
 */

export const STORY = {
  title: 'משרד אחד, הרבה זכויות',
  lead: 'משרד המשפטים הוא הגוף שהמדינה הפקידה בידיו את השמירה על זכויות. כל יחידה בו שומרת על זכות אחרת: על הבית שלך, על הרצון שלך, על החירות שלך, על המידע שלך ועל הזכות שלך להתחיל מחדש.',
  chapters: [
    { kicker: 'הסיפור הכולל', title: 'זכות שאין מי שישמור עליה היא רק מילים',
      text: 'חוק יכול להבטיח קניין, שוויון או פרטיות. כדי שההבטחה תתקיים, מישהו צריך לרשום את הנכס, לברר את התלונה, לייצג את מי שאין לו עורך דין ולבדוק שהשלטון עצמו פועל כדין. זה מה שהיחידות של משרד המשפטים עושות, כל יום.' },
    { kicker: 'איך זה בנוי', title: 'משרד אחד, עשרות שומרים',
      text: 'בראש המשרד עומד שר המשפטים. המנהל הכללי אחראי על כל יחידות המשרד: הרשויות, הנציבויות, בתי הדין, השירותים, המטה, וגם ייעוץ וחקיקה ופרקליטות המדינה, שבראשן מבחינה מקצועית עומדת היועצת המשפטית לממשלה. לצד המשרד פועלות באחריות השר שתי יחידות עצמאיות: רשות האכיפה והגבייה והנהלת בתי המשפט.' },
    { kicker: 'מה מחבר ביניהן', title: 'כל יחידה, זכות אחת לפחות',
      text: 'הטאבו שומר על זכות הקניין ברישום נכס. האפוטרופוס הכללי ורשם הירושה שומרים על הזכות שרצונו של אדם יכובד. הסניגוריה שומרת על החירות. הרשות להגנת הפרטיות שומרת על המידע האישי. יחידות המטה הן התשתית שמאפשרת לכל אלה לפעול.' },
  ],
};

export const RIGHTS = [
  { id: 'property', name: 'הזכות לקניין', short: 'קניין', color: '#2E9C95', glyph: 'key',
    promise: 'מה שרשום על שמך שייך לך: בית, קרקע, המצאה או שם מסחרי.',
    how: 'מרשמים אמינים, שומה הוגנת והגנה על קניין רוחני.' },
  { id: 'will', name: 'הזכות שרצונך יכובד', short: 'רצון', color: '#8C6BB1', glyph: 'feather',
    promise: 'הרצון שלך נשמר גם כשאינך יכול לנהל את ענייניך, וגם אחרי מותך.',
    how: 'צוואות וירושות, ייפוי כוח מתמשך ופיקוח על אפוטרופסים.' },
  { id: 'liberty', name: 'הזכות לחירות ולהליך הוגן', short: 'חירות', color: '#2459A6', glyph: 'scale',
    promise: 'אדם לא יאבד את חירותו בלי הליך הוגן, ייצוג וביקורת.',
    how: 'ייצוג לחשודים ולנאשמים, חנינות ובירור תלונות על גופי חקירה.' },
  { id: 'access', name: 'הזכות לגישה לצדק', short: 'גישה לצדק', color: '#E88D54', glyph: 'door',
    promise: 'אפשר לממש זכות גם בלי כסף, ידע או קשרים.',
    how: 'סיוע משפטי, הכוונה ראשונית ומיצוי זכויות.' },
  { id: 'equality', name: 'הזכות לשוויון ולכבוד', short: 'שוויון', color: '#D0607E', glyph: 'hands',
    promise: 'כל אדם זכאי ליחס שווה, לנגישות ולחיים בלי גזענות.',
    how: 'נציבויות שוויון, מאבק בגזענות ומדיניות לאוכלוסיות פגיעות.' },
  { id: 'privacy', name: 'הזכות לפרטיות ולמידע', short: 'פרטיות ומידע', color: '#4C8DCB', glyph: 'eye',
    promise: 'המידע עליך מוגן, והמידע של הציבור נגיש לציבור.',
    how: 'הגנת הפרטיות, חופש המידע והעמדת מידע לציבור.' },
  { id: 'security', name: 'הזכות לביטחון ולהגנה', short: 'ביטחון', color: '#B5534B', glyph: 'shield',
    promise: 'מי שנפגע מעבירה לא נשאר לבד, והכסף של כולנו מוגן מפשיעה.',
    how: 'זכויות נפגעי עבירה, אכיפה פלילית ומאבק בהלבנת הון.' },
  { id: 'governance', name: 'הזכות לשלטון הוגן', short: 'שלטון הוגן', color: '#1B3A5C', glyph: 'landmark',
    promise: 'השלטון פועל לפי החוק, ויש מי שבודק אותו.',
    how: 'ייעוץ וחקיקה, תביעה, נציבויות תלונות וביקורת.' },
  { id: 'fresh-start', name: 'הזכות להתחלה חדשה', short: 'התחלה חדשה', color: '#E0A526', glyph: 'sunrise',
    promise: 'חובות לא צריכים להיות מאסר עולם כלכלי.',
    how: 'חדלות פירעון ושיקום כלכלי, הליכי גבייה הוגנים ופיצוי.' },
  { id: 'occupation', name: 'חופש העיסוק והיזמה', short: 'עיסוק ויזמה', color: '#3E9A6B', glyph: 'briefcase',
    promise: 'אפשר לעבוד במקצוע, להקים חברה ולפתוח עמותה, והציבור יכול לסמוך עליהם.',
    how: 'רישוי מקצועות, רישום תאגידים ואסדרה.' },
  { id: 'family', name: 'הזכות למשפחה ולזהות', short: 'משפחה וזהות', color: '#A3708F', glyph: 'home',
    promise: 'זוגיות, משפחה, מעמד ושייכות מוכרים ומוגנים.',
    how: 'רישום זוגיות, בתי הדין לענייני מעמד אישי והחלטות על מעמד והגירה.' },
  { id: 'enablers', name: 'התשתית שמאפשרת', short: 'תשתית', color: '#64788A', glyph: 'gear',
    promise: 'השומרים צריכים בית, תקציב, אנשים, טכנולוגיה ונתונים.',
    how: 'יחידות המטה: אסטרטגיה, כספים, שירות, תקשורת, ביטחון, רכש, הון אנושי ודיגיטל.' },
];

/** rights: הראשונה היא העיקרית. guard: משפט אחד על מה היחידה שומרת. glyph: סמל הלוגו. */
export const UNIT_STORY = {
  'state-attorney': { rights: ['governance', 'security'], glyph: 'gavel', guard: 'שומרת על שלטון החוק: מעמידה לדין בשם הציבור ומייצגת את המדינה בבתי המשפט.' },
  legislation: { rights: ['governance'], glyph: 'book', guard: 'שומרת שהחוקים והחלטות הממשלה יעמדו בזכויות היסוד.' },
  'public-defender': { rights: ['liberty', 'access'], glyph: 'shield', guard: 'שומרת על החירות ועל ההליך ההוגן של חשודים ונאשמים שזכאים לייצוג.' },
  'legal-aid': { rights: ['access', 'equality'], glyph: 'hand', guard: 'שומר על הזכות לייצוג משפטי למי שאין לו אמצעים.' },
  pardons: { rights: ['liberty'], glyph: 'dove', guard: 'שומרת על האפשרות לחסד ולתיקון אחרי עונש.' },
  victims: { rights: ['security'], glyph: 'heart', guard: 'שומרת על זכויות נפגעי עבירה לאורך ההליך הפלילי.' },
  mahash: { rights: ['liberty', 'governance'], glyph: 'search', guard: 'שומרת על הציבור מפני שימוש לרעה בכוח השיטור.' },
  'land-registry': { rights: ['property'], glyph: 'key', guard: 'שומרת על זכות הקניין ברישום נכס: מה שרשום בטאבו שייך לך.' },
  'land-appraisal': { rights: ['property'], glyph: 'map', guard: 'שומר על שווי הוגן כשהמדינה קונה, מוכרת או מפקיעה מקרקעין.' },
  professions: { rights: ['occupation'], glyph: 'badge', guard: 'שומר על חופש העיסוק, ועל הציבור שפוגש בעלי מקצוע מורשים.' },
  corporations: { rights: ['occupation', 'property'], glyph: 'building', guard: 'שומרת על חופש ההתאגדות והיזמה ועל האמון בחברות ובעמותות.' },
  patents: { rights: ['property', 'occupation'], glyph: 'bulb', guard: 'שומרת על הקניין הרוחני של ממציאים, מעצבים ובעלי סימני מסחר.' },
  'general-guardian': { rights: ['will', 'property'], glyph: 'feather', guard: 'שומר על רצונו של אדם ועל רכושו: בצוואה, בירושה ובאפוטרופסות.' },
  insolvency: { rights: ['fresh-start'], glyph: 'sunrise', guard: 'שומר על הזכות להתחלה חדשה למי שנקלע לחובות, ועל זכויות הנושים.' },
  aml: { rights: ['security', 'governance'], glyph: 'coins', guard: 'שומרת על המערכת הכלכלית מפני הלבנת הון ומימון טרור.' },
  privacy: { rights: ['privacy'], glyph: 'eye', guard: 'שומרת על הפרטיות ועל המידע האישי של כל אדם.' },
  'enforcement-collection': { rights: ['fresh-start', 'property'], glyph: 'scale', guard: 'שומרת על זכותם של זוכים לגבות חוב, ועל זכויות החייבים בהליך.' },
  disability: { rights: ['equality'], glyph: 'access', guard: 'שומרת על שוויון ונגישות לאנשים עם מוגבלות.' },
  'anti-racism': { rights: ['equality'], glyph: 'hands', guard: 'שומרת על הזכות לכבוד ולחיים בלי גזענות.' },
  'social-division': { rights: ['equality', 'access'], glyph: 'users', guard: 'שומרת על אוכלוסיות פגיעות דרך מחקר, מדיניות ותיאום בין משרדים.' },
  'foi-unit': { rights: ['privacy', 'governance'], glyph: 'doc', guard: 'שומרת על זכות הציבור לדעת: חופש המידע ברשויות הציבוריות.' },
  'public-info': { rights: ['privacy'], glyph: 'mail', guard: 'שומר על זכות הציבור לקבל מידע ממשרד המשפטים.' },
  'judges-ombudsman': { rights: ['governance', 'liberty'], glyph: 'scale', guard: 'שומרת על האמון במערכת השפיטה, דרך בירור תלונות על שופטים.' },
  natam: { rights: ['governance'], glyph: 'scale', guard: 'שומרת על התנהלות הוגנת של מייצגי המדינה בבתי המשפט.' },
  'audit-regulation': { rights: ['governance'], glyph: 'clipboard', guard: 'שומרת על ביקורת פנימית מקצועית בגופים הציבוריים.' },
  mabatan: { rights: ['liberty'], glyph: 'search', guard: 'שומר על כבודם וזכויותיהם של נחקרים, דרך בירור תלונות.' },
  'marriage-registrar': { rights: ['family'], glyph: 'rings', guard: 'שומר על הזכות להקים משפחה ולהירשם כזוג.' },
  'planning-appeals': { rights: ['property', 'governance'], glyph: 'map', guard: 'שומר על הזכות לערער על החלטות תכנון ובנייה.' },
  'legal-guidance': { rights: ['access'], glyph: 'compass', guard: 'שומרת על הזכות לדעת מה מגיע לך ולממש את זכויותיך.' },
  'traffic-court': { rights: ['liberty', 'access'], glyph: 'road', guard: 'שומר על הליך הוגן בעררים על החלטות בתחום התעבורה.' },
  'immigration-tribunals': { rights: ['family', 'liberty'], glyph: 'globe', guard: 'שומרים על הליך הוגן בהחלטות על מעמד, הגירה ומשמורת.' },
  'sharia-courts': { rights: ['family'], glyph: 'home', guard: 'שומרים על דיני המשפחה והמעמד האישי לפי הדין השרעי.' },
  'druze-courts': { rights: ['family'], glyph: 'home', guard: 'שומרים על דיני המשפחה והמעמד האישי בעדה הדרוזית.' },
  'appeals-committee': { rights: ['fresh-start', 'family'], glyph: 'hand', guard: 'שומרת על הזכאות לפיצוי לעסקים שנפגעו, ועל הקשר עם משפחות.' },
  strategy: { rights: ['enablers'], glyph: 'compass', guard: 'מכוונת את המשרד ליעדים ומודדת את ההתקדמות.' },
  'legal-advisor': { rights: ['enablers', 'governance'], glyph: 'book', guard: 'שומרת שהמשרד עצמו יפעל כדין.' },
  'public-service': { rights: ['enablers', 'access'], glyph: 'chat', guard: 'שומר שכל פנייה של אזרח תקבל מענה.' },
  spokesperson: { rights: ['enablers'], glyph: 'megaphone', guard: 'מספר לציבור על הזכויות ועל השירותים.' },
  finance: { rights: ['enablers'], glyph: 'coins', guard: 'מנהל את הכסף שמממן את השירותים.' },
  budgets: { rights: ['enablers'], glyph: 'chart', guard: 'מתכנן את התקציב של המשרד ובוחן את משמעויותיו.' },
  'emergency-cyber': { rights: ['enablers', 'security'], glyph: 'lock', guard: 'שומר על האנשים, המידע והמבנים של המשרד.' },
  'internal-audit': { rights: ['enablers', 'governance'], glyph: 'search', guard: 'בודק שהמשרד פועל כראוי ומברר תלונות.' },
  procurement: { rights: ['enablers'], glyph: 'building', guard: 'מספקת את הבית, הציוד והשירותים לעבודה.' },
  'foreign-relations': { rights: ['enablers'], glyph: 'globe', guard: 'מחברת את המשרד לעולם.' },
  'hr-division': { rights: ['enablers'], glyph: 'users', guard: 'מגייסת, מפתחת ושומרת על האנשים שעושים את העבודה.' },
  'digital-tech': { rights: ['enablers'], glyph: 'cpu', guard: 'בונה את התשתית הדיגיטלית של השירותים.' },
};

/**
 * מבנה המשרד לניווט בזום. צומת עם unit מקושר ליחידה באטלס.
 * כשיש ליחידה שירותים בכרטיסייה ואין לה תתי־יחידות כאן, השירותים נוספים בבנייה כרמה העמוקה.
 */
const sub = (names) => names.map((n) => ({ name: n, kind: 'sub' }));
export const ORG = {
  id: 'minister', name: 'שר המשפטים', kind: 'root',
  note: 'ממונה על משרד המשפטים, שבראשו המנהל הכללי, ועל שתי יחידות עצמאיות.',
  children: [
    { id: 'dg', name: 'המנהל הכללי', kind: 'branch',
      note: 'אחראי על כל יחידות המשרד, כולל ייעוץ וחקיקה ופרקליטות המדינה.',
      children: [
        { id: 'deputy-dg', name: 'המשנה למנהל הכללי', kind: 'role', glyph: 'landmark', rights: ['enablers'],
          note: 'תפקיד בהנהלת המשרד, ישירות מתחת למנהל הכללי (לפי תרשים המבנה בדוח השנתי).' },
        { id: 'ag', name: 'ייעוץ, חקיקה ופרקליטות', kind: 'cluster',
          note: 'חלק מהמשרד, באחריות המנהל הכללי. מבחינה מקצועית בראש המערך עומדת היועצת המשפטית לממשלה.',
          children: [
            { unit: 'state-attorney', children: [
              { name: 'פרקליטויות המחוז', kind: 'cluster', note: 'בכל מחוז פועלות פרקליטות פלילית ופרקליטות אזרחית, ובראש כל אחת פרקליט או פרקליטת מחוז. בתל אביב פועלת גם פרקליטות מיסוי וכלכלה.',
                children: [
                  { id: 'd-north', name: 'פרקליטות מחוז צפון', kind: 'sub' },
                  { id: 'd-haifa', name: 'פרקליטות מחוז חיפה', kind: 'sub', note: 'הכהונה הקודמת בראש הפרקליטות האזרחית הסתיימה, ולא אותר פרסום על ממלא/ת תפקיד חדש/ה.' },
                  { id: 'd-center', name: 'פרקליטות מחוז מרכז', kind: 'sub' },
                  { id: 'd-tlv', name: 'פרקליטות מחוז תל אביב', kind: 'sub' },
                  { id: 'd-jlm', name: 'פרקליטות מחוז ירושלים', kind: 'sub' },
                  { id: 'd-south', name: 'פרקליטות מחוז דרום', kind: 'sub' },
                ] },
              { name: 'מחלקות המטה', kind: 'cluster', children: sub(['המחלקה הפלילית', 'המחלקה האזרחית', 'המחלקה הכלכלית', 'המחלקה הפיסקלית', 'המחלקה לעניינים בין־לאומיים', 'המחלקה למשפט העבודה', 'מחלקת הבג"צים', 'המחלקה להנחיית תובעים', 'היחידה לאכיפה אזרחית', 'יחידת עררים', 'יחידת עיכוב הליכים', 'יחידת הסייבר', 'יחידת הניהול']) },
            ] },
            { unit: 'legislation', children: sub(['מחלקת ניהול ותפקידים מיוחדים', 'היחידה למשפט עברי', 'היחידה להבניית החקיקה', 'המחלקה למשפט ציבורי־חוקתי', 'המחלקה למשפט ציבורי־מנהלי', 'המחלקה למשפט אזרחי', 'המחלקה למשפט פלילי', 'המחלקה למשפט כלכלי', 'המחלקה למשפט בין־לאומי', 'הממונה על העזרה המשפטית']) },
          ] },
        { id: 'c-business', name: 'שירותים עסקיים ומרשמים', kind: 'cluster', children: [
          { unit: 'land-registry' }, { unit: 'general-guardian' }, { unit: 'insolvency' }, { unit: 'corporations' },
          { unit: 'patents' }, { unit: 'aml' }, { unit: 'land-appraisal' }, { unit: 'professions' } ] },
        { id: 'c-social', name: 'שירותים חברתיים וזכויות', kind: 'cluster', children: [
          { unit: 'social-division' }, { unit: 'privacy' }, { unit: 'disability' }, { unit: 'anti-racism' },
          { unit: 'foi-unit' }, { unit: 'public-info' }, { unit: 'marriage-registrar' }, { unit: 'audit-regulation' } ] },
        { id: 'c-aid', name: 'ייצוג וסיוע משפטי', kind: 'cluster', children: [
          { unit: 'public-defender' }, { unit: 'legal-aid' }, { unit: 'legal-guidance' } ] },
        { id: 'c-justice', name: 'נפגעים, חנינות וחקירות', kind: 'cluster', children: [
          { unit: 'victims' }, { unit: 'pardons' }, { unit: 'mahash' } ] },
        { id: 'c-complaints', name: 'תלונות ציבור', kind: 'cluster', children: [
          { unit: 'judges-ombudsman' }, { unit: 'natam' }, { unit: 'mabatan' } ] },
        { id: 'c-courts', name: 'בתי דין וועדות ערר', kind: 'cluster', children: [
          { unit: 'sharia-courts' }, { unit: 'druze-courts' }, { unit: 'immigration-tribunals' }, { unit: 'traffic-court' },
          { unit: 'appeals-committee' }, { unit: 'planning-appeals' } ] },
        { id: 'c-staff', name: 'מטה', kind: 'cluster', children: [
          { unit: 'strategy' }, { id: 'cdo', name: 'יחידת ה-CDO: נתונים ובינה מלאכותית', kind: 'unit-like', glyph: 'spark', rights: ['enablers'],
            guard: 'שומרת שהמשרד ינוהל לפי נתונים, ימדוד את מה שחשוב וישתמש בבינה מלאכותית לטובת האזרח.' },
          { unit: 'legal-advisor' }, { unit: 'public-service' }, { unit: 'spokesperson' }, { unit: 'finance' }, { unit: 'budgets' },
          { unit: 'hr-division' }, { unit: 'digital-tech' }, { unit: 'emergency-cyber' }, { unit: 'internal-audit' },
          { unit: 'procurement' }, { unit: 'foreign-relations' } ] },
      ] },
    { unit: 'enforcement-collection', independent: true,
      note: 'יחידה עצמאית באחריות שר המשפטים. אינה כפופה למנהל הכללי, והתקציב שלה לא נספר עם יחידות המשרד.' },
    { id: 'courts-admin', name: 'הנהלת בתי המשפט', kind: 'external', independent: true,
      note: 'יחידה עצמאית באחריות שר המשפטים. אינה כפופה למנהל הכללי, והתקציב שלה לא נספר עם יחידות המשרד.' },
  ],
};

/** מספר המנהל בגיליון "מנהלי יחידות" → מזהה היחידה באטלס */
export const MANAGER_UNIT = {
  1: 'spokesperson', 2: 'emergency-cyber', 3: 'internal-audit', 4: 'mabatan', 5: 'public-service', 6: 'finance',
  7: 'budgets', 8: 'professions', 9: 'land-appraisal', 10: 'traffic-court', 11: 'druze-courts', 12: 'sharia-courts',
  13: 'immigration-tribunals', 14: 'general-guardian', 15: 'social-division', 16: 'foi-unit', 17: 'anti-racism',
  18: 'audit-regulation', 19: 'foreign-relations', 20: 'insolvency', 21: 'public-info', 22: 'legal-aid',
  23: 'public-defender', 24: 'aml', 25: 'privacy', 26: 'land-registry', 27: 'appeals-committee', 28: 'procurement',
  29: 'strategy', 30: 'planning-appeals', 31: 'legislation', 32: 'legal-advisor', 33: 'pardons', 34: 'victims',
  35: 'disability', 36: 'natam', 37: 'judges-ombudsman', 38: 'state-attorney', 39: 'patents', 40: 'corporations',
  41: 'marriage-registrar',
  43: 'hr-division', 44: 'digital-tech',
  // משנים לפרקליט המדינה ופרקליטי המחוז
  45: 'state-attorney', 46: 'state-attorney', 47: 'state-attorney', 48: 'state-attorney', 49: 'state-attorney', 50: 'state-attorney',
  51: 'state-attorney', 52: 'state-attorney', 53: 'state-attorney', 54: 'state-attorney', 55: 'state-attorney', 56: 'state-attorney',
  57: 'state-attorney', 58: 'state-attorney', 59: 'state-attorney', 60: 'state-attorney',
  // מנהלי אגפים בתוך יחידה
  66: 'procurement',
  // המשנים ליועצת המשפטית לממשלה
  61: 'legislation', 62: 'legislation', 63: 'legislation', 64: 'legislation',
};

/** סדר ההצגה בעמוד האנשים: קבוצות לפי סוג היחידה. כל חלק מפנה לאשכול במבנה הארגוני או ליחידה. */
export const PEOPLE_GROUPS = [
  { id: 'staff', name: 'המטה', lead: 'המשנה למנכ״ל, הסמנכ״לים וראשי האגפים שמנהלים את המשרד עצמו: אסטרטגיה, כספים, הון אנושי, רכש, דוברות וטכנולוגיה.', parts: [{ cluster: 'c-staff', first: ['deputy-dg', 'strategy', 'hr-division', 'legal-advisor', 'procurement'] }] },
  { id: 'counsel', name: 'ייעוץ וחקיקה', lead: 'המשנים ליועצת המשפטית לממשלה, לפי תחומי המשפט שבאחריותם.', parts: [{ unit: 'legislation' }] },
  { id: 'prosecution', name: 'פרקליטות המדינה', lead: 'פרקליט המדינה, המשנים שלו ופרקליטי המחוז.', parts: [
    { unit: 'state-attorney', level: 'head', name: 'פרקליט המדינה והמשנים' },
    { unit: 'state-attorney', level: 'district', name: 'פרקליטי המחוז', note: 'פרקליטות מחוז חיפה (אזרחי) לא מופיעה: הכהונה הקודמת הסתיימה, ולא אותר פרסום על ממלא/ת תפקיד חדש/ה.' } ] },
  { id: 'service', name: 'יחידות שנותנות שירות', lead: 'היחידות שהציבור פוגש: רישום, רישוי, ייצוג, סיוע והגנה על זכויות.', parts: [
    { cluster: 'c-business' }, { cluster: 'c-social' }, { cluster: 'c-aid' }, { cluster: 'c-justice' } ] },
  { id: 'complaints', name: 'תלונות ציבור', lead: 'הגופים שבודקים תלונות על שופטים, על מייצגי המדינה ועל חקירות.', parts: [{ cluster: 'c-complaints' }] },
  { id: 'courts', name: 'בתי דין וועדות ערר', lead: 'מי שמנהלים את בתי הדין ואת ועדות הערר שבמשרד.', parts: [{ cluster: 'c-courts' }] },
];

export const EXTRA_MANAGERS = [
  { n: 42, name: 'ד״ר אריאל נבו', role: 'מנהל נתונים ובינה מלאכותית (CDO)', unit: null, orgId: 'cdo',
    unitName: 'יחידת ה-CDO: נתונים ובינה מלאכותית', status: 'נמסר', note: 'מוביל את כיווני הפעולה בתחום הנתונים והבינה המלאכותית במשרד.' },
];

/** כיווני הפעולה בתחום הנתונים והבינה המלאכותית, כפי שד"ר אריאל נבו מקדם במשרד */
export const CDO = {
  title: 'נתונים ובינה מלאכותית',
  lead: 'משרד שמודד את מה שחשוב, מנהל לפי נתונים, מבין לעומק את מה שקורה ומשתמש בבינה מלאכותית כדי לחסוך זמן לעובדים ולתת לאזרח שירות טוב יותר.',
  pillars: [
    { id: 'measure', name: 'מדידה והערכה', color: '#E0A526', glyph: 'target',
      lead: 'לדעת אם המדיניות עובדת, ולא רק אם היא בוצעה.',
      points: ['פרויקט מדידת האפקטיביות של מדיניות: מה השתנה בעולם בזכות ההחלטה', 'חתירה למדידה בכל יחידה: לכל שירות מדד של היקף, זמן, איכות ושביעות רצון', 'הערכת מצב יחידתית בנתונים, יחידה אחר יחידה'],
      match: /הערכת מצב|מדד|מדיד|אפקטיב|רצידיביזם|הערכה/ },
    { id: 'data', name: 'דאטה', color: '#2E9C95', glyph: 'database',
      lead: 'ניהול מבוסס נתונים, מהלשכה ועד השירות.',
      points: ['דשבורד משרד המשפטים: תמונת מצב אחת לכל ההנהלה', 'נתונים לציבור: שקיפות, אתרים פתוחים ומאגרים נגישים', 'תשתית נתונים אחידה ובעלי תפקיד דאטה ביחידות'],
      match: /דשבורד|נתוני|נתונים|דאטה|מאגר|Workspace|אתר|תקנים/ },
    { id: 'analytics', name: 'אנליטיקה', color: '#4C8DCB', glyph: 'chart',
      lead: 'להפוך נתונים לתובנות שמשפרות יעילות וערך לאזרח.',
      points: ['שיפור היעילות והערך לאזרח מתוך ניתוח תהליכים', 'מחקרי עומק והשוואות בין־לאומיות', 'אנליסטים ביחידות ומחזורי הכשרה Data Hands-On'],
      match: /ניתוח|אנליסט|מחקר|השוואה|פיקוח|סימנים מחשידים|Hands-On|מתודולוגיה/ },
    { id: 'ai', name: 'בינה מלאכותית', color: '#8C6BB1', glyph: 'spark',
      lead: 'חדשנות שחוסכת זמן לעובדים ומשפרת את השירות לאזרח.',
      points: ['חדשנות להתייעלות ולאזרח: צ\'אטבוט ארגוני, חיפוש חכם, סיכום ותמלול', 'המשך הנעה לשימוש ולפיתוח: פיילוטים, הדרכות ורישיונות', 'מוכנות דאטה לבינה מלאכותית: מידע נקי, מתויג ומאובטח', 'מרכז בינה מלאכותית וחדשנות במשרד'],
      match: /AI|בינה מלאכותית|צ'אטבוט|Gemini|RAG|וקטורי|סיכום|תמלול|Summ|SUMIT|IPRally|PatSeer|Novelty|חדשנות|מודל שפה/ },
  ],
};

/** הכניסה הראשונה לעמוד היחידות: שמונה תחומים מהמבנה הארגוני, עם ציור ומשפט פשוט. ניסוח עריכתי. */
export const UNIT_AREAS = [
  { cluster: 'c-business', art: 'business', lead: 'רושמים, מאשרים ומפקחים: דירות, חברות, פטנטים, ירושות וחובות.', meet: 'כשקונים דירה, פותחים חברה, רושמים פטנט, מטפלים בירושה או מסתבכים בחובות.' },
  { cluster: 'c-aid', art: 'aid', lead: 'נותנים ייצוג והכוונה משפטית גם למי שאין לו אמצעים.', meet: 'כשצריך עורך דין ואין איך לשלם, כשנעצרים, או כשלא ברור לאן פונים.' },
  { cluster: 'c-social', art: 'social', lead: 'שומרים על שוויון, על פרטיות ועל הזכות לקבל מידע.', meet: 'כשנתקלים באפליה או בחוסר נגישות, כשמישהו משתמש במידע האישי שלכם, או כשמבקשים מידע מרשות ציבורית.' },
  { cluster: 'c-justice', art: 'justice', lead: 'מלווים נפגעי עבירה, מטפלים בבקשות חנינה וחוקרים חשדות נגד שוטרים.', meet: 'כשנפגעים מעבירה, כשמבקשים חנינה, או כשיש חשד לעבירה של שוטר.' },
  { cluster: 'c-courts', art: 'courts', name: 'בתי דין וועדות ערר', lead: 'מכריעים במחלוקות בתחומים מיוחדים: משפחה, הגירה, תעבורה ותכנון.', meet: 'כשמערערים על החלטה של רשות, או כשצריך הכרעה בענייני משפחה ומעמד אישי.' },
  { cluster: 'c-complaints', art: 'complaints', lead: 'בודקים תלונות על שופטים, על מייצגי המדינה ועל חקירות.', meet: 'כשרוצים להתלונן על ההתנהלות של שופט, של מי שמייצג את המדינה או של חוקר.' },
  { cluster: 'ag', art: 'legal', lead: 'מעמידים לדין, מייצגים את המדינה בבתי המשפט ומלווים את החקיקה.', meet: 'כשמוגש כתב אישום, כשהמדינה היא צד בתיק, או כשהממשלה מקדמת חוק.' },
  { cluster: 'c-staff', art: 'staff', name: 'יחידות המטה', lead: 'מנהלים את המשרד עצמו: תקציב, אנשים, טכנולוגיה, רכש ודוברות.', meetLabel: 'איפה מרגישים אותן?', meet: 'מאחורי הקלעים. הן דואגות שלכל שאר היחידות יהיו אנשים, תקציב, מבנים ומערכות.' },
];
