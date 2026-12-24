/* ---------------------------------------------------------------
   Words, in English and in Hebrew. TXT is the language in use.
   [square brackets] are drawn as a key. A line that names a key has
   a second version for touch screens.
   --------------------------------------------------------------- */
const touchy = () =>
  document.body.classList.contains('touch') || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches);
const K2 = (keys, touch) => ({ keys, touch });

const TEXT = {
  en: {
    dir: 'ltr',
    title: 'Katawise',
    other: { lang: 'he', name: 'עברית' },
    space: 'Space',
    ana: 'ana',
    kata: 'kata',
    season: ['Winter', 'Spring', 'Summer', 'Autumn'],
    months: {
      tishrei: 'Tishrei',
      cheshvan: 'Cheshvan',
      kislev: 'Kislev',
      tevet: 'Tevet',
      shvat: 'Shevat',
      adar: 'Adar',
      nisan: 'Nisan',
      iyar: 'Iyar',
      sivan: 'Sivan',
      tammuz: 'Tammuz',
      av: 'Av',
      elul: 'Elul',
      adarb: 'Adar II',
      adara: 'Adar I',
    },
    date: (day, month) => day + ' ' + month,

    /* fixed words on the page: data-t, data-a and data-tip in page.html name them */
    page: {
      view: 'An island of blocks. Arrows to walk, space to turn into the fourth dimension.',
      hint: 'Hint',
      hintKey: 'Hint (H)',
      undo: 'One step back',
      undoKey: 'One step back (Z)',
      again: 'Start the month over',
      againKey: 'Start over (R)',
      sound: 'Sound',
      soundKey: 'Sound (M)',
      calendar: 'Calendar',
      calendarKey: 'Calendar (Esc)',
      dial: 'Turn into the fourth dimension',
      space: 'Space',
      titleScreen: 'Title screen',
      title: 'Katawise',
      sub: 'A cat game in four dimensions',
      today: 'Today’s puzzle',
      games: 'More games',
      won: 'The end of the month',
      badgeCat: 'Kata',
      badgeYarn: 'Yarn',
      badgePar: 'Shortest',
      route: 'Your way through the seasons',
      retry: 'Again',
      copy: 'Copy result',
      fail: 'This browser can’t show 3D',
      failHow: 'The game needs WebGL 2. Try an up-to-date browser, or turn on hardware acceleration in its settings.',
    },
    keys: '[Arrows] walk, [Space] turns, [Z] steps back, [R] starts over, [H] gives a hint, [M] is sound',
    go: { first: 'Go find her', more: 'Keep looking', again: 'Again, from Tishrei' },
    solved: name => name + '. Solved.',
    steps: n => (n === 1 ? '1 step' : n + ' steps'),
    best: (n, yarn) => n + ' steps. It can’t be done in fewer' + (yarn ? ', yarn included.' : '.'),
    could: (n, goal, yarn) => n + ' steps. It can be done in ' + goal + (yarn ? ', yarn included.' : '.'),
    next: { day: 'Another puzzle', month: name => 'On to ' + name, year: 'To the calendar' },
    copy: { done: 'Copied', blocked: 'Copying was blocked' },
    result: (name, n, goal) => ['Katawise, ' + name, n + ' steps, shortest ' + goal],
    yarnCount: n => n + ' of 12',
    found: ', found',
    now: 'Now',
    wheel: 'The months of the year',
    back: { game: 'Back to the game', title: 'Close' },
    rule: 'Way blocked? Go to a season where it’s open, walk on, and come back to the season Kata is in.',
    fact: 'The year here is the Hebrew one, so it begins in autumn. Ana and kata are the real names of the two directions in the fourth dimension. The mathematician Charles Hinton came up with them in the 19th century.',

    newcomer: 'First time here? The month of Tishrei teaches the idea in a minute. It’s in the calendar.',
    stuck: K2('Stuck? [H], or the paw above, shows the next step.', 'Stuck? The paw above shows the next step.'),
    turnNext: K2('Next step: [Space].', 'Next step: the dial below.'),
    tooDeep: 'That’s too deep for a hint. Try going back a few steps.',
    noWay: K2(
      'You can’t reach her from here any more. [Z] takes back a step.',
      'You can’t reach her from here any more. The arrow above takes back a step.',
    ),
    finale: ['Kata is back home.', 'She acts as if nothing happened.'],
    allYarn: 'You found all the yarn. A month has opened that wasn’t there before.',
    moreYarn: n =>
      (n === 1 ? 'One more ball of yarn is' : n + ' more balls of yarn are') + ' out there in the fourth dimension. She knows exactly where.',

    /* said once in the whole game, the first time it happens */
    common: {
      edge: 'The world ends here. In this direction, anyway.',
      water: 'The water’s cold. All water is, always, if you ask Kata.',
      yarn: 'A ball of yarn. She leaves them on purpose.',
      climb: 'A crate that won’t budge is a step.',
      pushw: 'The crate went into another season. Someone there is in for a surprise.',
      splash: 'A crate in the water is a bridge.',
      plate: 'The gate stays open as long as something sits on the button.',
      gate: 'The gate is shut. Its button is somewhere else in the year.',
      here: 'Kata is sitting right here, only in another season.',
    },
    /* The first month teaches the one idea of the game. Every line is the next thing to do, worked out from where
       you stand and from the solver's way to the cat, and it stays on the screen until it is done. */
    coach: {
      toWall: K2('Kata is on the other side of the wall. [Arrows] to walk to her.', 'Kata is on the other side of the wall. Swipe to walk to her.'),
      shut: K2(
        'In autumn the wall is shut. [Space] shows this same spot in all the seasons.',
        'In autumn the wall is shut. Tap the dial below to see this same spot in all the seasons.',
      ),
      stripes: K2(
        'Each stripe is a season, and you are standing in autumn. [→] once, into winter.',
        'Each stripe is a season, and you are standing in autumn. Swipe once, into winter.',
      ),
      enter: K2('Now you are in winter. [Space] again, to go in.', 'Now you are in winter. Tap the dial again, to go in.'),
      gap: 'The same spot, in winter. Here the wall has a gap. Go through it.',
      ghost: 'The see-through Kata marks where she sits in autumn. Walk to her.',
      here: K2(
        'Kata is sitting right here, only in autumn. [Space] once more.',
        'Kata is sitting right here, only in autumn. Tap the dial once more.',
      ),
      cat: 'There she is, on the autumn stripe. Walk to her.',
      last: key =>
        K2('There she is, on the autumn stripe. [' + key + '] and you’re there.', 'There she is, on the autumn stripe. One step, and you’re there.'),
      past: 'You got past the wall. Now just walk to her.',
      other: ['', 'The wall is shut in spring too.', 'The wall is shut in summer too.'],
      toWinter: 'The gap is in winter. Walk to the white stripe.',
      toAutumn: 'Kata is in autumn. Walk to the orange stripe.',
      turn: K2('[Space] shows all the seasons.', 'The dial shows all the seasons.'),
      back: K2('[Space] again, to go into this season.', 'Tap the dial again, to go into this season.'),
      follow: 'Follow the paw prints.',
    },
    words: {
      tishrei: { start: ['The house was locked, and Kata got out anyway.'], end: 'The wall never moved. You went around it, by way of winter.' },
      cheshvan: {
        start: [
          'Three walls. Each one is open in a different season.',
          K2('Stuck? [H], or the paw above, shows the next step.', 'Stuck? The paw above shows the next step.'),
        ],
        wall: K2(
          'This wall is open in some other season. [Space], and go find it.',
          'This wall is open in some other season. Tap the dial, and go find it.',
        ),
        turned: ['Who’s that, four seasons away? That’s you.', 'Don’t wave. They’ll wave back.'],
        end: 'You kept going right for a whole year. That’s not supposed to work.',
      },
      kislev: {
        start: ['One block up is a step. Two is climbing.', 'You can drop from any height. Cats take this for granted.'],
        turned: ['You can also drag the dial slowly, and peek at what’s in between.'],
        end: 'She landed on her feet. So did you, roughly.',
      },
      tevet: {
        start: ['That’s not Kata. It’s only her spot, in another season.'],
        end: 'An island in the middle of a lake. She’s dry, and she won’t explain.',
      },
      shvat: {
        start: ['There’s a crate here. That explains why she came this way.', 'You can push. You can’t pull.'],
        end: 'Your height comes along from one season to the next. Nobody wrote that down anywhere.',
      },
      adar: {
        start: ['The river is frozen only now. The rest of the year it’s wet, as rivers tend to be.'],
        end: 'That’s exactly how she crossed. Minus the crate.',
      },
      nisan: {
        start: ['A gate in spring, and its button in autumn. Whoever planned this was probably a cat.'],
        end: 'The gate didn’t stop her. No gate has ever stopped her.',
      },
      iyar: {
        start: ['On every tall pillar, if you wait long enough, a cat appears.', 'One crate, and a whole year to walk around it.'],
        end: 'She saw everything from up there. She had notes, and kept them to herself.',
      },
      sivan: {
        start: ['Two crates. Neither of them is where you need it.'],
        end: 'She would have climbed into the crate, but you were standing on it.',
      },
      tammuz: { start: ['In summer the river is dry. Somebody drank it, and there’s a suspect.'], end: 'She denies it. Her whiskers are wet.' },
      av: {
        start: ['Blocked on the right. Blocked on the left. Blocked in front.', 'That leaves one more direction.'],
        end: 'She had to think for a moment here too. About a moment.',
      },
      elul: {
        start: ['The house. The door is locked. The window is closed. She’s inside.', 'Now you know how she does it.'],
        door: ['In spring the door is open. Spring cleaning.', 'The furniture moves between seasons. Everyone knows who moves it.'],
        end: '',
      },
      adarb: {
        start: ['A month that exists only in some years. She knows it well.'],
        end: 'This is the hardest month of the year, and most years it doesn’t happen at all.',
      },
    },
    /* daily puzzles: one line for every day of the week, which gets harder as it goes */
    puzzle: no => 'Puzzle ' + no,
    puzzleStart: (no, all, level) => 'Puzzle ' + no + ' of ' + all + '. Level ' + level + ' of 7.',
    week: [
      'Sunday. A short one, so nobody gets scared off.',
      'Monday. There’s a crate. There’s always a crate.',
      'Tuesday. It isn’t far. It just isn’t in a straight line.',
      'The middle of the week. From here on it only gets more tangled.',
      'Thursday. Two crates, and neither of them is any help.',
      'Friday. The gate closes early.',
      'Saturday. You’ve got time, which is good, because you’ll need it.',
    ],
    dayEnd: ['See you tomorrow. She makes no promises.', 'She’ll be here tomorrow too. Or somewhere.', 'That was enough for her today.'],
    moreEnd: ['She left. As usual. In the usual direction.', 'She’s already in the next puzzle.', 'She saw you coming, so she went.'],
  },

  he: {
    dir: 'rtl',
    title: 'אנה הלכה קטה?',
    other: { lang: 'en', name: 'English' },
    space: 'רווח',
    ana: 'אנה',
    kata: 'קטה',
    season: ['חורף', 'אביב', 'קיץ', 'סתיו'],
    months: {
      tishrei: 'תשרי',
      cheshvan: 'חשוון',
      kislev: 'כסלו',
      tevet: 'טבת',
      shvat: 'שבט',
      adar: 'אדר',
      nisan: 'ניסן',
      iyar: 'אייר',
      sivan: 'סיוון',
      tammuz: 'תמוז',
      av: 'אב',
      elul: 'אלול',
      adarb: 'אדר ב׳',
      adara: 'אדר א׳',
    },
    date: (day, month) => letters(day) + ' ב' + month,

    page: {
      view: 'אי של קוביות. חיצים כדי ללכת, רווח כדי לסובב לממד הרביעי.',
      hint: 'רמז',
      hintKey: 'רמז (H)',
      undo: 'צעד אחורה',
      undoKey: 'צעד אחורה (Z)',
      again: 'להתחיל את החודש מחדש',
      againKey: 'מהתחלה (R)',
      sound: 'צליל',
      soundKey: 'צליל (M)',
      calendar: 'לוח השנה',
      calendarKey: 'השנה (Esc)',
      dial: 'לסובב אל הממד הרביעי',
      space: 'רווח',
      titleScreen: 'מסך הפתיחה',
      title: 'אנה הלכה קטה?',
      sub: 'משחק חתולים בארבעה ממדים',
      today: 'החידה של היום',
      games: 'עוד משחקים',
      won: 'סוף החודש',
      badgeCat: 'קטה',
      badgeYarn: 'צמר',
      badgePar: 'הכי קצר',
      route: 'הדרך שלכם בין העונות',
      retry: 'עוד פעם',
      copy: 'העתקת התוצאה',
      fail: 'הדפדפן הזה לא מצליח להציג תלת־ממד',
      failHow: 'המשחק צריך WebGL 2. נסו דפדפן מעודכן, או הפעילו האצת חומרה בהגדרות.',
    },
    keys: '[חיצים] הולכים, [רווח] מסובב, [Z] צעד אחורה, [R] מהתחלה, [H] רמז, [M] צליל',
    go: { first: 'לצאת לחפש', more: 'להמשיך לחפש', again: 'שוב, מתשרי' },
    solved: name => name + '. נפתרה.',
    steps: n => (n === 1 ? 'צעד אחד' : n + ' צעדים'),
    best: (n, yarn) => n + ' צעדים. אי אפשר לקצר' + (yarn ? ', עם הצמר.' : '.'),
    could: (n, goal, yarn) => n + ' צעדים. אפשר ב־' + goal + (yarn ? ', עם הצמר.' : '.'),
    next: { day: 'עוד חידה', month: name => 'ל' + name, year: 'ללוח השנה' },
    copy: { done: 'הועתק', blocked: 'ההעתקה נחסמה' },
    result: (name, n, goal) => ['אנה הלכה קטה? ' + name, n + ' צעדים, הכי קצר ' + goal],
    yarnCount: n => n + ' מתוך 12',
    found: ', נמצאה',
    now: 'עכשיו',
    wheel: 'חודשי השנה',
    back: { game: 'חזרה למשחק', title: 'סגירה' },
    rule: 'הדרך חסומה? עוברים לעונה שבה היא פתוחה, מתקדמים, וחוזרים לעונה של קטה.',
    fact: 'אָנָה וקָטָה הם השמות האמיתיים של שני הכיוונים בממד הרביעי. המתמטיקאי צ׳ארלס הינטון המציא אותם במאה ה־19.',

    newcomer: 'פעם ראשונה פה? חודש תשרי מלמד את הרעיון בדקה. הוא מחכה בלוח השנה.',
    stuck: K2('נתקעתם? [H], או הכף למעלה, מראים את הצעד הבא.', 'נתקעתם? הכף למעלה מראה את הצעד הבא.'),
    turnNext: K2('הצעד הבא: [רווח].', 'הצעד הבא: העיגול למטה.'),
    tooDeep: 'זה עמוק מדי בשביל רמז. נסו לחזור כמה צעדים.',
    noWay: K2('מפה כבר אי אפשר להגיע אליה. [Z] מחזיר צעד.', 'מפה כבר אי אפשר להגיע אליה. החץ למעלה מחזיר צעד.'),
    finale: ['קטה חזרה הביתה.', 'היא מתנהגת כאילו כלום לא קרה.'],
    allYarn: 'אספתם את כל הצמר. נפתח חודש שלא היה שם קודם.',
    moreYarn: n => (n === 1 ? 'נשאר עוד כדור צמר אחד' : 'נשארו עוד ' + n + ' כדורי צמר') + ' בממד הרביעי. היא יודעת בדיוק איפה.',

    common: {
      edge: 'פה נגמר העולם. בכיוון הזה, לפחות.',
      water: 'המים קרים. כל המים, תמיד, לדעת קטה.',
      yarn: 'כדור צמר. היא משאירה אותם בכוונה.',
      climb: 'ארגז שנתקע הוא מדרגה.',
      pushw: 'הארגז עבר עונה. מישהו שם יופתע.',
      splash: 'ארגז במים הוא גשר.',
      plate: 'השער פתוח כל עוד משהו יושב על הכפתור.',
      gate: 'השער סגור. הכפתור שלו נמצא במקום אחר בשנה.',
      here: 'קטה יושבת בדיוק כאן, רק בעונה אחרת.',
    },
    coach: {
      toWall: K2('קטה יושבת מעבר לקיר. [חיצים] כדי ללכת אליה.', 'קטה יושבת מעבר לקיר. החליקו על המסך כדי ללכת אליה.'),
      shut: K2('בסתיו הקיר סגור. [רווח] מראה את אותו מקום בכל העונות.', 'בסתיו הקיר סגור. געו בעיגול למטה, ותראו את אותו מקום בכל העונות.'),
      stripes: K2('כל פס הוא עונה, ואתם עומדים בסתיו. [→] פעם אחת, אל החורף.', 'כל פס הוא עונה, ואתם עומדים בסתיו. החליקו פעם אחת אל החורף.'),
      enter: K2('עכשיו אתם בחורף. שוב [רווח], כדי להיכנס אליו.', 'עכשיו אתם בחורף. געו שוב בעיגול, כדי להיכנס אליו.'),
      gap: 'אותו מקום, בחורף. פה יש פתח בקיר. לכו דרכו.',
      ghost: 'קטה השקופה מראה איפה היא יושבת בסתיו. לכו עד אליה.',
      here: K2('קטה יושבת בדיוק כאן, אבל בסתיו. עוד פעם [רווח].', 'קטה יושבת בדיוק כאן, אבל בסתיו. עוד פעם העיגול.'),
      cat: 'הנה היא, בפס של הסתיו. לכו אליה.',
      last: key => K2('הנה היא, בפס של הסתיו. [' + key + '], והגעתם.', 'הנה היא, בפס של הסתיו. צעד אחד, והגעתם.'),
      past: 'עברתם את הקיר. עכשיו פשוט לכו אליה.',
      other: ['', 'גם באביב הקיר סגור.', 'גם בקיץ הקיר סגור.'],
      toWinter: 'הפתח בקיר נמצא בחורף. לכו אל הפס הלבן.',
      toAutumn: 'קטה בסתיו. לכו אל הפס הכתום.',
      turn: K2('[רווח] מראה את כל העונות.', 'העיגול מראה את כל העונות.'),
      back: K2('שוב [רווח], כדי להיכנס לעונה הזאת.', 'געו שוב בעיגול, כדי להיכנס לעונה הזאת.'),
      follow: 'לכו לפי העקבות.',
    },
    words: {
      tishrei: { start: ['הבית היה נעול, וקטה יצאה בכל זאת.'], end: 'הקיר לא זז. הלכתם מסביב לו, דרך החורף.' },
      cheshvan: {
        start: [
          'שלושה קירות. כל אחד מהם פתוח בעונה אחרת.',
          K2('נתקעתם? [H], או הכף למעלה, מראים את הצעד הבא.', 'נתקעתם? הכף למעלה מראה את הצעד הבא.'),
        ],
        wall: K2('הקיר הזה פתוח בעונה אחרת. [רווח], ולחפש אותה.', 'הקיר הזה פתוח בעונה אחרת. העיגול, ולחפש אותה.'),
        turned: ['מי זה שם, ארבע עונות מפה? זה אתם.', 'אל תנופפו. גם הם ינופפו.'],
        end: 'הלכתם שנה שלמה ימינה. זה לא אמור לעבוד.',
      },
      kislev: {
        start: ['מדרגה של קובייה אחת זה בסדר. שתיים זה כבר טיפוס.', 'לרדת אפשר מכל גובה. לחתולים זה ברור.'],
        turned: ['אפשר גם לגרור את העיגול לאט, ולהציץ למה שיש באמצע.'],
        end: 'היא נחתה על הרגליים. גם אתם, בערך.',
      },
      tevet: { start: ['זאת לא קטה. זה רק המקום שלה, בעונה אחרת.'], end: 'אי באמצע אגם. היא לא נרטבה, והיא לא תסביר.' },
      shvat: {
        start: ['יש פה ארגז. זה מסביר למה היא עברה פה.', 'לדחוף אפשר. למשוך אי אפשר.'],
        end: 'הגובה עובר איתכם בין העונות. זה לא היה כתוב בשום מקום.',
      },
      adar: { start: ['הנהר קפוא רק עכשיו. בשאר השנה הוא רטוב, כמקובל.'], end: 'בדיוק ככה היא עברה. רק בלי הארגז.' },
      nisan: { start: ['שער באביב, והכפתור שלו בסתיו. מי שתכנן את זה היה כנראה חתול.'], end: 'השער לא עצר אותה. אף שער לא עצר אותה אף פעם.' },
      iyar: {
        start: ['על כל עמוד גבוה, אם מחכים מספיק, מופיעה חתולה.', 'ארגז אחד, ושנה שלמה ללכת סביבו.'],
        end: 'היא ראתה הכול מלמעלה. היה לה מה להגיד, והיא שתקה.',
      },
      sivan: { start: ['שני ארגזים. אף אחד מהם לא איפה שצריך.'], end: 'היא הייתה נכנסת לארגז, אבל אתם עמדתם עליו.' },
      tammuz: { start: ['בקיץ הנהר יבש. מישהו שתה אותו, ויש חשודה.'], end: 'היא מכחישה. השפם רטוב.' },
      av: { start: ['סגור מימין. סגור משמאל. סגור מקדימה.', 'נשאר כיוון אחד.'], end: 'גם היא הייתה צריכה לחשוב פה רגע. בערך רגע.' },
      elul: {
        start: ['הבית. הדלת נעולה. החלון סגור. היא בפנים.', 'עכשיו אתם יודעים איך היא עושה את זה.'],
        door: ['באביב הדלת פתוחה. ניקיון של פסח.', 'הרהיטים זזים בין העונות. כולם יודעים מי מזיז אותם.'],
        end: '',
      },
      adarb: { start: ['חודש שקיים רק לפעמים. היא מכירה אותו היטב.'], end: 'זה החודש הכי קשה בשנה, וברוב השנים הוא לא קורה בכלל.' },
    },
    puzzle: no => 'חידה ' + no,
    puzzleStart: (no, all, level) => 'חידה ' + no + ' מתוך ' + all + '. רמה ' + level + ' מתוך 7.',
    week: [
      'יום ראשון. חידה קצרה, כדי לא להבהיל אף אחד.',
      'יום שני. יש ארגז. תמיד יש ארגז.',
      'יום שלישי. פעמיים כי טוב, ופעם אחת קצת רחוק.',
      'אמצע השבוע. מפה זה רק מסתבך.',
      'יום חמישי. שני ארגזים, ואף אחד מהם לא עוזר.',
      'יום שישי. השער נסגר מוקדם.',
      'שבת. יש לכם זמן, וזה טוב, כי תצטרכו אותו.',
    ],
    dayEnd: ['נתראה מחר. היא לא מבטיחה כלום.', 'היא תהיה פה גם מחר. או איפשהו.', 'זה הספיק לה להיום.'],
    moreEnd: ['היא הלכה. כרגיל. בכיוון הרגיל.', 'היא כבר בחידה הבאה.', 'היא ראתה שבאתם, ולכן הלכה.'],
  },
};

let LANG = 'en',
  TXT = TEXT.en;
/* choose a language and write it into everything fixed on the page */
function speak(lang) {
  LANG = TEXT[lang] ? lang : 'en';
  TXT = TEXT[LANG];
  const html = document.documentElement,
    each = (what, put) => document.querySelectorAll('[data-' + what + ']').forEach(e => put(e, TXT.page[e.getAttribute('data-' + what)]));
  html.lang = LANG;
  html.dir = TXT.dir;
  document.title = TXT.title;
  each('t', (e, text) => (e.textContent = text));
  each('a', (e, text) => e.setAttribute('aria-label', text));
  each('tip', (e, text) => (e.title = text));
  const b = document.getElementById('lang');
  b.textContent = TXT.other.name;
  b.lang = TXT.other.lang;
}
