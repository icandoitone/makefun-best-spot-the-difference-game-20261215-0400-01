[![make.fun contest](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/icandoitone/makefun-best-spot-the-difference-game-20261215-0400-01/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/icandoitone/makefun-best-spot-the-difference-game-20261215-0400-01/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

# Lantern Row — Spot the Difference

Two paintings hang side by side in a lantern-lit night market — almost
identical. Almost. Find every difference before the lanterns burn down.

![Lantern Row mid-hunt: two night-market pictures side by side, two differences ringed in green, three still hiding](screenshots/1-lantern-row.jpg)

## How to play

Each scene shows an **original** picture on the left and a **changed** copy
on the right. Click a difference on *either* picture to ring it in green on
both. The big counter at the top always shows how many differences are
still hiding, with a dot for each one found.

- **3 scenes, rising difficulty** — Lantern Row (5 differences), Harbour at
  Dusk (7), The Moon Garden (9). Later scenes hide their changes in busier,
  darker corners.
- **A countdown with teeth** — 90 / 105 / 120 seconds per scene, and a
  wrong tap costs **5 seconds** plus your combo. Look before you click!
- **Combo scoring** — 100 points per find, +25 more for each quick find in
  a row; finishing a scene banks a time bonus of 10 points per second left.
- **Hints** — 3 per scene. A hint pulses a golden ring around one unfound
  difference, for −100 points.
- **Ranks** — finish all three scenes to earn a title from Wandering Guest
  to Master of Lantern Row.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Guess a difference (either picture) |
| Arrow keys + Enter / Space | Move the crosshair and guess by keyboard |
| Tab (or Q / E) | Switch the crosshair between pictures |
| H | Use a hint |
| P / Esc | Pause |
| R | Restart the scene |
| M | Mute |

## Features

- Every picture is **painted procedurally on canvas** — night market,
  harbour and moon garden, with seeded scatter (stars, cobblestones,
  blossom, fireflies) so the two copies are pixel-identical except where a
  difference says otherwise. No image files, no libraries, no network.
- Fair-but-sneaky differences: a lantern re-coloured, a sign flipped, a jar
  vanished, a cat that changed its coat, a lighthouse band repainted, a
  frog that hopped away…
- Satisfying feedback: glowing rings with tick badges on both pictures,
  spark bursts, rising score labels, a toast naming what you found, screen
  shake and a red cross on a wrong tap.
- **Synthesised WebAudio sound** — a chime that climbs with your combo, a
  wrong-tap buzz, hint shimmer, last-seconds ticks and a fanfare. No audio
  files.
- Title, pause, scene-complete, game-over (with the missed differences
  revealed in words) and victory screens; a screen-reader status line
  announces finds.

## Run it

Serve the folder with any static server and open `game/index.html`, or:

```sh
node serve.ts        # then open the printed localhost URL
```

The hand-in program copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/scenes.js` — the catalogue of scenes and differences (where
  each change sits, its click radius, and what it is called when found).
- `game/src/paint.js` — the procedural paintings; small named helpers
  (`lantern`, `awning`, `sailBoat`, `sittingCat`…) composed into three
  scenes, each branching on the difference ids switched on for that copy.
- `game/src/audio.js` — every sound, synthesised with oscillators.
- `game/src/main.js` — game state, input (mouse + keyboard), HUD, markers,
  particles and screens. Pictures are pre-rendered once per scene; frames
  only blit them and draw the interface.
- `main.ts` / `vendor/makefun-game.ts` — the make.fun hand-in program and
  its vendored dossier library (unchanged from the kit).

Screenshots are real headless-Chromium renders of the game, staged with the
`?shot=` modes listed in `shots.json`.

## License

MIT — see [LICENSE](LICENSE).
