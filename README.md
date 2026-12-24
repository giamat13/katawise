# Katawise

Puzzle games with one more direction. Each game lives in its own folder in `games/`. For now there is one, a puzzle game in four real dimensions.

![The title screen: a cat on a snowy island, under big letters that spell KATA](docs/title.jpg)

Kata the cat gets out of locked houses because she knows one more direction. In this game that direction is the seasons. Turn the world, and winter, spring, summer and autumn stand side by side, so a wall that is shut in autumn can be walked around by way of winter.

| Inside one season | The same house, turned: every stripe is a season |
|---|---|
| ![A house seen in summer, with a cat on the wardrobe](docs/house.jpg) | ![The same house cut across the seasons, with a door and a cat repeating every year](docs/house-turned.jpg) |

Ana and kata are the real names of the two directions along a fourth axis, the way up and down are along the third. Moving katawise is moving in the direction of kata, and following the cat.

## Play

Open `public/index.html` in a browser with WebGL 2 to play the main game; "More games" leads to the list. Each game is one file, and there is nothing to install. The game is in English, and the button in the corner switches it to Hebrew.

| | Keyboard and mouse | Touch |
|---|---|---|
| Walk | Arrows or WASD, or click a square | Swipe |
| Turn into the fourth dimension | Space, or click the dial | Tap the dial |
| Look in between | Drag the dial | Drag the dial |
| One step back | Z | ↷ |
| Hint | H | The paw |
| Start over | R | ↻ |
| Calendar | Esc | ⊕ |

- **Twelve months**, from Tishrei to Elul. The first one teaches the idea, one instruction at a time.
- **A ball of yarn** hides in every month. All twelve open a month that exists only in some years.
- **A puzzle for every day**, out of 371, which get harder from Sunday to Saturday.
- **Hints** come from a solver that looks for the shortest way from wherever you are standing.

## How it works

Every block in the world has four sizes: width, height, depth, and how much of the year it lasts. The graphics card cuts a three-dimensional slice out of that, and only the slice is drawn. Turning rotates the slice by 90°, so left and right are traded for the seasons. The year is round, so walking on through the seasons brings you back to where you were.

The music is made while you play. The four seasons play the same chords on different instruments, and the turned view plays them all at once.

| File | What is in it |
|---|---|
| `shared/rules.js` | The rules, and the solver that hints and tests use |
| `games/ana-halcha-kata/levels.js` | The months: four maps each, one for every season |
| `games/ana-halcha-kata/daily.js` | The daily puzzles |
| `games/ana-halcha-kata/words.js` | Every word in the game, in English and in Hebrew |
| `shared/engine.js` | WebGL 2, shaders, and the cut through the fourth dimension |
| `shared/world.js`, `shared/figures.js`, `shared/stage.js` | Turning a map into blocks, the kid and the cat, camera and light |
| `shared/sound.js` | Music and sounds, all synthesized |
| `games/ana-halcha-kata/game.js` | Input, animation, hints, menus, saving |

## Change it

```
npm install
npm run build     builds public/ from games/ and shared/
npm test          plays the game in Chrome: every month, a sample of the days, both languages
npm run months    after changing a map: solves every month and writes down the shortest answers
npm run days      puts the puzzles from tools/mine/ into the game
```

A map is text. A digit is a height, `#` is a wall, `~` is water, `o` is a crate, `H` is where you start and `K` is Kata. The rest is explained at the top of `games/ana-halcha-kata/levels.js`.

<div dir="rtl">

## אנה הלכה קטה?

משחק חידות בארבעה ממדים. החתולה קטה נעלמת מבתים נעולים, כי היא מכירה עוד כיוון אחד. במשחק הכיוון הזה הוא עונות השנה: מסובבים את העולם, וארבע העונות נפרשות זו ליד זו. קיר שסגור בסתיו אפשר לעקוף דרך החורף.

כדי לשחק, פותחים את `public/index.html` בדפדפן ומשחקים; הכפתור "עוד משחקים" מוביל לרשימת המשחקים. אין מה להתקין. המשחק נפתח באנגלית, והכפתור בפינה מעביר לעברית.

חיצים הולכים, רווח מסובב, Z צעד אחורה, H רמז, R מהתחלה, Esc לוח השנה.

</div>
