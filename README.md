# DUSTLINE — Canyon Rescue Run

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Huntter12/flight-game-20261220-v4/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Huntter12/flight-game-20261220-v4/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Entry for the make.fun bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200).

A golden-hour bush plane, a red-rock canyon, and a stranded hiker signalling
with an orange flare. Thread the glowing gates between the spires, drop the
rescue kit into the target ring under crosswind, then land on the dirt strip
by the adobe town — sink rate, centreline and speed all graded.

## Why this design (measured series)

This is the fourth entry in a blind-round series, designed against its own
judged evidence:

- v1 "AURORA WING" (cockpit-first, dense illustrated night scene, huge lit
  instrument panel, glowing runway dead centre): round 1 rank 785/8650,
  64.73% — the best of the series.
- v2 "NEON HARBOR" (sparse perspective cockpit): 56.02% (−8.7).
- v3 "SOLSTICE POST" (bright daylight chase view): 59.19%.
- The previous day's edition: chase views 56.8/55.9/58.6, cockpit final 56.6.

Hypothesis: the winning formula is cockpit-first density and drama — a dense
scene, narrative rescue objects, a glowing target dead ahead, and a huge
legible panel/HUD. DUSTLINE returns to that formula, fixes v1's one weakness
(no aircraft in frame) by putting the nose, prop blur and both wingtips
inside the cockpit frame, and moves to a fresh setting the series never used:
a sunset desert canyon with layered mesas, a turquoise river, a freight
train on a trestle bridge, an adobe town with lit windows, dust devils and
the hiker's flare smoke column.

## The game

- **8 missions** with different goals: calm canyon circuit, spire slalom,
  crosswind kit drop, low-fuel return, dust storm, train-timing crossing,
  gusty strip landing, sunset time trial.
- **Flight model**: throttle/energy trade-offs, stall below the red arc,
  gusts and crosswind, fuel burn quadratic in throttle, hull damage from
  rock scrapes and spire strikes, flaps and landing gear.
- **Scoring**: gate accuracy, kit-drop distance from the ring, landing grade
  (centreline / speed / sink), hull remaining and time against par — rolled
  into an S–D grade board.
- **Progression**: rescue coins buy hangar upgrades (6 lines × 3 tiers:
  engine, wing kit, long tank, hull plating, guided kit, bush brakes);
  best grades and a logbook persist between sessions.
- **Chart room**: canyon mission map, hangar, logbook and weather readout.
- **Cameras**: cockpit view with a five-gauge lit panel (attitude, airspeed,
  altimeter, HSI, VSI — all with numerals — plus fuel/hull/throttle bars and
  warning lamps) and a chase view on `C`. Gate-assist arrow on `T`.
- Procedural canvas art and WebAudio synth only; seeded RNG; fully offline.

## Controls

| Key | Action |
| --- | --- |
| W/S or ↑/↓ | climb / descend |
| A/D or ←/→ | bank and turn |
| E / Q | throttle up / down |
| Space | drop rescue kit |
| F / G | flaps / landing gear |
| C / T | camera / gate assist |
| P / H / M / R | pause / help / mute / restart |

Mouse clicks work in the chart room and nudge the nose in flight; touch is
supported for taps and steering drags.

## Run and test

```sh
node serve.ts            # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
node tools/shots.mjs     # retake the four 1280x480 screenshots (headless Chrome)
node tools/playtest.mjs  # scripted playtest with real keyboard/mouse input
```

Screenshot scenes are deterministic: `?shot=cover|chart|victory|defeat&seed=7`.

## Structure

`game/src/` is split into single-job modules: `config`, `rng`, `missions`,
`upgrades`, `state`, `input`, `physics`, `terrain`, `cockpit`, `panel`,
`hud`, `screens`, `audio`, `effects`, `shots`, `main`, plus shared `draw`
helpers. `main.ts` at the root hands the game in; `vendor/makefun-game.ts`
is the kit library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
