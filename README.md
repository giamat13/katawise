# Katawise

Puzzle games with one more direction. Each game lives in its own folder in `games/`:

- **Katawise**, the main game: a puzzle game in four real dimensions, in English and Hebrew.
- **[Another Me](#another-me)** (עוד אני): time-loop puzzles with a team of yourself, in Hebrew.

![The title screen: a cat on a snowy island, under big letters that spell KATA](docs/title.jpg)

Kata the cat gets out of locked houses because she knows one more direction. In this game that direction is the seasons. Turn the world, and winter, spring, summer and autumn stand side by side, so a wall that is shut in autumn can be walked around by way of winter.

| Inside one season | The same house, turned: every stripe is a season |
|---|---|
| ![A house seen in summer, with a cat on the wardrobe](docs/house.jpg) | ![The same house cut across the seasons, with a door and a cat repeating every year](docs/house-turned.jpg) |

Ana and kata are the real names of the two directions along a fourth axis, the way up and down are along the third. Moving katawise is moving in the direction of kata, and following the cat.

## Play

Open `public/index.html` in a browser with WebGL 2 to play the main game; "More games" leads to the list, which also recommends more games by the same maker (picked by `giamat13.com/api/more`). Each game is one file, and there is nothing to install. The game is in English, and the button in the corner switches it to Hebrew.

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
| `games/katawise/levels.js` | The months: four maps each, one for every season |
| `games/katawise/daily.js` | The daily puzzles |
| `games/katawise/words.js` | Every word in the game, in English and in Hebrew |
| `shared/engine.js` | WebGL 2, shaders, and the cut through the fourth dimension |
| `shared/world.js`, `shared/figures.js`, `shared/stage.js` | Turning a map into blocks, the kid and the cat, camera and light |
| `shared/sound.js` | Music and sounds, all synthesized |
| `games/katawise/game.js` | Input, animation, hints, menus, saving |

## Another Me

![A small round figure and its see-through echoes on a floating island, in front of a golden gate](games/another-me/card.jpg)

Some puzzles cannot be solved alone, so you work with yourself. Walk around a floating island, press the loop button, and you are back at the start, while an echo of you repeats exactly what you did. Get to the golden gate.

- It goes by turns: echoes move only when you move or wait. When an echo is done, it stays where it stopped.
- Plates open gates and bridges of their colour while somebody stands on them, heavy plates need two, and a laser stops at the first one who walks into it, so that echo shields everybody behind it. Later worlds add blinking lasers, arrows, jump pads, mirrors, high ground, clouds and more.
- Many worlds, each with a new sign or mixture, from morning to a starry night, and no ending screen. Every island was proven solvable by a program that also knows the shortest answer; up to three stars for coming close to it.
- The steps are the music: every body is an instrument, and every cell is a note.

| | Keyboard | Touch or mouse |
|---|---|---|
| Walk | Arrows or WASD | Swipe, or tap a place |
| Wait a turn | Space | Tap yourself, or the hourglass |
| Loop | Enter | לולאה |
| One step back, also over a loop | Z | ↷ |
| Start over | R | ↻ |
| See the solution | H twice | The lamp twice |
| All islands | Esc | ⊞ |

| File in `games/another-me/` | What is in it |
|---|---|
| `rules.js` | The rules. Everything follows from the paths walked so far, so undo just cuts a path |
| `islands/*.txt` | The islands, one file for every world. `LEVELS.md` explains the signs and how to make more |
| `tools/check.js`, `tools/solve.js` | Proves that every island can be solved, needs all its echoes and is unlike the others, then writes `levels.js`. What fails stays out |
| `tools/grow.js` | Looks for tight versions of a rough island |
| `tools/models.py` | Builds all the models in Blender and writes `models.js` |
| `world.js`, `figures.js`, `stage.js` | The look of every world, the figures, camera and light |
| `game.js`, `words.js`, `page.html` | Turns, loops, menus, music and saving; every word; the page |

## Change it

```
npm install
npm run build     builds public/ from games/ and shared/
npm test          plays the games in Chrome; npm test -- play runs only the tests with that name
npm run months    Katawise, after changing a map: solves every month and writes down the shortest answers
npm run days      Katawise: puts the puzzles from tools/mine/ into the game
npm run islands   Another Me, after changing islands/: proves them all and writes levels.js
blender -b --factory-startup -P games/another-me/tools/models.py    Another Me, after changing a model
```

### Add a game

Make a folder `games/<id>/` and run `npm run build`: the game gets its page at `public/<id>/index.html` and its place in the list. The folder needs:

- `game.json`: the name and one line about it, in English and Hebrew.
- `card.jpg`: a 16:9 picture for the list.
- `page.html`: the page. `/*CSS*/` and `/*JS*/` are where the code goes, and a button with the id `games` leads to `../games/index.html`.
- `game.js`, and any other file of the list `ORDER` in `tools/build.js`. A file that the folder does not have comes from `shared/`, so a game brings only what is different.

A Katawise map is text. A digit is a height, `#` is a wall, `~` is water, `o` is a crate, `H` is where you start and `K` is Kata. The rest is explained at the top of `games/katawise/levels.js`.

<div dir="rtl">

## Katawise

משחק חידות בארבעה ממדים. החתולה קטה נעלמת מבתים נעולים, כי היא מכירה עוד כיוון אחד. במשחק הכיוון הזה הוא עונות השנה: מסובבים את העולם, וארבע העונות נפרשות זו ליד זו. קיר שסגור בסתיו אפשר לעקוף דרך החורף.

כדי לשחק, פותחים את `public/index.html` בדפדפן ומשחקים; הכפתור "עוד משחקים" מוביל לרשימת המשחקים. אין מה להתקין. המשחק נפתח באנגלית, והכפתור בפינה מעביר לעברית.

חיצים הולכים, רווח מסובב, Z צעד אחורה, H רמז, R מהתחלה, Esc לוח השנה.

## עוד אני

יש חידות שאי אפשר לפתור לבד, אז עובדים בצוות עם עצמכם. הולכים באי מרחף, לוחצים על "לולאה", חוזרים להתחלה, וההד שלכם חוזר בדיוק על מה שעשיתם. המטרה בכל אי: להגיע לשער הזהב.

חיצים הולכים, רווח מחכה תור, Enter לולאה, Z צעד אחורה, R מהתחלה, H פעמיים מראה את הפתרון, Esc כל האיים.

</div>
