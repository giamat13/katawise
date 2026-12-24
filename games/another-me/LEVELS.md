# Making islands for "עוד אני"

A turn-based puzzle on a small floating island. You walk to the golden gate `E`, and you cannot do it alone, so you work with yourself.

## How a turn works

- You move one cell up, right, down or left (`U R D L`) or wait (`W`). All bodies move at the same time.
- The loop button ends your walk and puts you back at `S`. From then on an **echo** repeats that walk from the first turn, every time. When its walk is over it **stays where it ended** and goes on pressing, blocking and carrying there.
- While you record walk 2 only echo 1 exists, while you record walk 3 echoes 1 and 2 exist, and so on. So echo 1 did everything alone, and echo 2 could already use the help of echo 1.
- Any number of bodies fit on one cell. Echoes are never blocked and never hurt.
- `echoes` is how many echoes the player may use. The checker insists that fewer are not enough.
- An answer looks like `RRDW|DDRU`: walk 1, loop, walk 2. The score is the total number of steps.

## Signs

One cell is one sign, with a space between signs. Every row has the same number of cells. At most 11 by 9 cells.

| Sign | What it is |
|---|---|
| `.` `#` `-` | floor; rock (stops bodies and beams); sky (nobody walks there, beams fly over it) |
| `S` `E` | start; golden gate. Exactly one of each |
| `r` `b` `y` `g` | plate of a colour. A colour is **on** while all plates of that colour are pressed |
| `R` `B` `Y` `G` | gate: can be entered only while its colour is on. A closed gate stops beams. Whoever stands in it keeps it open for others |
| `R=` `B=` `Y=` `G=` | bridge: like a gate, but beams always fly over it |
| `r2` `r3` | heavy plate: needs 2 (3) bodies on it at once |
| `*>` `*<` `*^` `*v` | laser (solid). Its beam goes straight until rock, a closed gate, high ground or a body stops it. If you are the first body in the beam your walk ends on that cell, and your echo will stand there and shield everybody behind it (and on the same cell). In the last walk that means losing |
| `*>110` | blinking laser: 1 is a turn with a beam, 0 without, repeated. Turn 0 is the start, your first move ends in turn 1 |
| `<` `>` `^` `v` | arrow: you may step onto it and off it only in its direction |
| `@1` `@1` | a pair of pads: stepping on one puts you on the other in the same turn. Up to `@4` |
| `/` `\` | mirror (solid): turns a beam by 90 degrees |
| `+` `+r` `+R` `+E` ... | the same thing on high ground. You may always step down. You can step up only from a cell where an echo stands with you: you climb on its head. High ground stops beams |
| `~ ~> ~` | cloud: starts on the cell with the arrow, moves one cell every turn along its straight line of `~`, and comes back. You step onto it where it is **after** the turn, and it carries you, also when you wait |
| `r!` | lever: pressed once, by anybody, it stays pressed until the loop starts again |
| `r~3` | hourglass plate: stays pressed for 3 more turns after it was left (1 to 6) |
| `r?` | eye (solid): counts as a pressed plate while **no** beam reaches it. No gate or bridge may stand on that beam's way |

## An islands file

```
@ heavy-05 | שניים לפני הדלת | 2
// echo 2 leaves the heavy plate early because it is needed at the bridge
. r2 . #
S . . R
# # . E

@ heavy-06 | ...
```

`id | Hebrew name | echoes`, one line with the idea in English, the map, an empty line.

## Tools (run in games/another-me)

- `node tools/check.js islands/03-heavy.txt` says for every island whether it passes, and if not, why. For islands that pass it prints the number of steps, how hard it is, and the **story** of the shortest answer: what every body passed and who helped it. `Ga(1)`: through a gate of colour a that body 1 holds open. `Ba` bridge, `S1(2)` past beam 1 in the shade of body 2, `K1` past beam 1 while it was dark, `X1` stopped by beam 1, `U(1)` up from the head of body 1, `T` pads, `A` arrow, `C` cloud; `!` lever, `~` hourglass, `?` eye. `m` after S, K or X: the beam came over a mirror. Two islands with the same story do not pass (also when the other one is in an earlier world), and neither do islands that look alike. At most 4 islands of a world may rest on the same idea: the same helps between the same bodies, whatever the colours, the order and the repeats.
- `node tools/grow.js <seeds file> --sec 40 --want 2` takes rough islands in the same format and looks for tight versions of them. Seeds may be too easy or impossible. It keeps the outline roughly, the number of echoes and every kind of sign, and adds at most `--more 2` things. It works on 2 seeds at a time, so 12 seeds with `--sec 40` take about 5 minutes. Islands with 3 echoes need more seconds.

## What a good island is

- **One idea that can be said in a sentence**, and a different one on every island. Not the same trick with the furniture moved.
- Few things, much to think about. 4 to 10 things (plates, gates, lasers...) are plenty.
- Small: 12 to 35 cells to stand on, and at most 25 with 3 echoes.
- Echoes that do things on their way (go, wait, go on, help twice) are better than echoes that walk to a plate and stand there.
- 10 to 30 steps. More than 40 does not pass: long answers are mostly waiting.
- Different outlines: a ring, a cross, two islets, a long pier, stairs, a hook, a courtyard with rooms, a figure eight, a comb. Use `-` to give the island a shape.

Ideas to start from: an echo that has to be let through a gate by an earlier echo; one echo that serves two gates at different times; a plate behind the gate it opens; you must open the way for yourself before you loop; an echo that ends in a gate and holds it like a doorstop; two walks that cross and swap roles; the short way that spoils the timing; the useful place to be hit by a beam is not the first place it reaches; a plate all bodies pass in a row; the last walk must wait for an echo; an echo whose last cell matters more than its way; everybody meets on one cell.

## How to make a world

A world is one file, `islands/NN-name.txt`, with ids `name-01`, `name-02`, ... Each world brings one new sign (or a new mixture), and every island in it needs that sign: without it the island would have another answer.

1. The first 3 or 4 islands are made by hand and tiny. Each teaches one thought about the new sign, without a word of text.
2. The rest is a climb: `hard` from about 14 to 45 and more, spread evenly.
3. Write about 12 seeds at a time, each a different idea with a different outline, and run `grow.js` on them with `--steps 28` (in the foreground, with a long timeout). A find is a proposal: take it when its idea fits in a sentence and it is unlike what is there already, at most 2 from one seed, and improve it by hand. Turn useless rock at the rim into sky (`-`), so that the island gets a nice shape.
4. Run `check.js`, fix or drop what fails, and go on until the number asked for passes.

Hebrew names: 1 to 4 words, natural and a bit playful, about the idea of that island, no nikud, no emoji, none twice.
