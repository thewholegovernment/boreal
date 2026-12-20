# Animation catalog

209 clips in 26 categories, 192 distinct props and 499 event cues.

Durations use seconds at normal speed. Event times run from 0 at the start to 1 at the end.
Prop IDs come from sampling the default equipment at every cue and at 25 equal intervals.
Run `node tests/catalog.mjs` after changing clips to refresh this file.

- [Postures](#category-1) (13)
- [Movement](#category-2) (9)
- [Woodcutting](#category-3) (8)
- [Firewood](#category-4) (6)
- [Keeping warm](#category-5) (5)
- [Fire tending](#category-6) (6)
- [Cooking](#category-7) (4)
- [Foraging](#category-8) (4)
- [Meals](#category-9) (12)
- [Rest](#category-10) (12)
- [Flintlock](#category-11) (14)
- [Tracking](#category-12) (4)
- [Trapping](#category-13) (7)
- [Field dressing](#category-14) (21)
- [Fishing](#category-15) (8)
- [Needlework \& hides](#category-16) (6)
- [Bandaging](#category-17) (2)
- [Workshop](#category-18) (7)
- [Farming](#category-19) (10)
- [Farm chores](#category-20) (6)
- [Objects](#category-21) (14)
- [Lantern](#category-22) (5)
- [Cold](#category-23) (6)
- [Weather](#category-24) (5)
- [Expression](#category-25) (10)
- [Exertion](#category-26) (5)

<a name="category-1"></a>

## Postures

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `stand` | Standing idle | `stand` | 3.7 | loop | — | — |
| `crouch` | Crouch | `crouch` | 3.7 | loop | — | — |
| `kneel` | One knee | `kneel` | 3.7 | loop | — | — |
| `knees` | Both knees | `knees` | 3.7 | loop | — | — |
| `sit` | Ground seat | `sit` | 3.7 | loop | — | — |
| `bench` | Sit on a bench | `bench` | 3.7 | loop | `bench` | — |
| `edge` | Bedside | `edge` | 3.7 | loop | `bed` | — |
| `lie` | Lie on the ground | `lie` | 3.7 | loop | — | — |
| `sleep` | Sleep | `sleep` | 3.7 | loop | `bedroll` | — |
| `rise-sit` | Rise from ground seat | `sit` | 2.25 | once | — | `standing` 0.9 |
| `rise-bench` | Rise from bench | `bench` | 2.25 | once | `bench` | `standing` 0.9 |
| `rise-edge` | Rise from bed | `edge` | 2.25 | once | `bed` | `standing` 0.9 |
| `rise-lie` | Rise from lying down | `lie` | 3.65 | once | — | `standing` 0.9 |

<a name="category-2"></a>

## Movement

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `walk` | Walk | `walk` | 0.676 | loop | — | `right-step` 0, `left-step` 0.5 |
| `run` | Run | `run` | 0.592 | loop | — | `right-step` 0, `left-step` 0.5 |
| `sneak` | Crouch walk | `sneak` | 1.23 | loop | — | `right-step` 0, `left-step` 0.5 |
| `stalk` | Cautious stalk | `stalk` | 1.64 | loop | — | `right-step` 0, `left-step` 0.5 |
| `wade` | Shallow water | `wade` | 1.14 | loop | `shallows` | `right-step` 0, `left-step` 0.5 |
| `snow` | Deep snow | `snow` | 1.36 | loop | `snowbank` | `right-step` 0, `left-step` 0.5 |
| `laden` | Heavy load | `laden` | 1.17 | loop | `crate` | `right-step` 0, `left-step` 0.5 |
| `tired` | Exhausted walk | `tired` | 1.25 | loop | — | `right-step` 0, `left-step` 0.5 |
| `limp` | Limp | `limp` | 1.05 | loop | — | `right-step` 0, `left-step` 0.372 |

<a name="category-3"></a>

## Woodcutting

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `draw-axe` | Unsling axe | `stand` | 1.6 | once | `axe` | `grasp` 0.27 |
| `axe-rest` | Axe at rest | `stand` | 3.2 | loop | `axe` | — |
| `axe-walk` | Walk with axe | `walk` | 0.76 | loop | `axe` | — |
| `chop` | Felling cut | `stand` | 1.65 | loop | `axe`, `chip`, `hemlock`, `notch` | `wood-impact` 0.578, `chips` 0.607, `recover` 0.884 |
| `alternate` | Open a felling notch | `stand` | 3.18 | loop | `axe`, `chip`, `hemlock`, `notch` | `top-cut` 0.289, `under-cut` 0.789 |
| `split` | Split firewood | `stand` | 1.92 | loop | `axe`, `chip`, `felledBlock`, `roundWood` | `wood-impact` 0.578, `chips` 0.607, `recover` 0.884 |
| `trim` | Trim branches | `stand` | 1.05 | loop | `brushLimb`, `chip`, `felledBlock`, `hatchet` | `wood-impact` 0.578, `chips` 0.607, `recover` 0.884 |
| `stow-axe` | Stow axe | `stand` | 1.6 | once | `axe` | `release` 0.73 |

<a name="category-4"></a>

## Firewood

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `pick-branches` | Gather fallen branches | `stand` | 3.45 | once | `wood-branch`, `wood-fork` | `Grasp branch` 0.32, `Lift branch` 0.37, `Grasp fork` 0.52, `Lift fork` 0.57 |
| `lift-log` | Lift a log | `stand` | 3.6 | once | `wood-log` | `Grip bark` 0.34, `Lift off` 0.43, `Clear knees` 0.72, `Settle load` 0.92 |
| `shoulder-log` | Carry a log on one shoulder | `walk` | 1.24 | loop | `wood-log` | `Right step` 0, `Left step` 0.5 |
| `carry-firewood` | Carry an armful of firewood | `laden` | 1.42 | loop | `wood-armful` | `Right step` 0, `Left step` 0.5 |
| `place-round` | Set log on chopping block | `stand` | 2.94 | once | `wood-block`, `wood-round` | `Set down` 0.53, `Release` 0.63 |
| `stack-firewood` | Stack firewood | `stand` | 3.12 | once | `wood-billet`, `wood-rick` | `Align billet` 0.48, `Nest in stack` 0.6, `Release` 0.69 |

<a name="category-5"></a>

## Keeping warm

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `fire-kneel` | Kneel beside fire | `stand` | 2.67 | once | `camp`, `fire-lick`, `fire-spark` | `step` 0.32, `knee-down` 0.79 |
| `fire-sit` | Sit beside fire | `stand` | 4.93 | once | `camp`, `fire-lick`, `fire-spark` | `brace` 0.419, `seated` 0.663, `settle` 0.85 |
| `fire-palms` | Hold hands toward fire | `stand` | 4.13 | hold | `camp`, `fire-lick`, `fire-spark` | `palms-in` 0.374, `ease-back` 0.81 |
| `fire-rub` | Rub hands together | `stand` | 2.68 | loop | `camp`, `fire-lick`, `fire-spark` | `rub` 0.1875, `rub` 0.5625 |
| `fire-crouch` | Warm hands crouching | `crouch` | 5.26 | hold | `camp`, `fire-lick`, `fire-spark` | `warm-left` 0.282, `warm-right` 0.736 |

<a name="category-6"></a>

## Fire tending

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `fire-tinder` | Prepare tinder | `knees` | 3.36 | loop | `fire-nest`, `fire-shaving` | `pinch` 0.24, `strip` 0.43, `lay-tinder` 0.67 |
| `fire-flint` | Strike flint and steel | `knees` | 2.31 | once | `fire-flint`, `fire-nest`, `fire-spark`, `fire-steel` | `set-flint` 0.22, `steel-contact` 0.458, `catch` 0.735 |
| `fire-blow` | Blow gently on tinder | `knees` | 3.91 | loop | `fire-lick`, `fire-nest`, `fire-spark` | `inhale` 0.216, `exhale` 0.491, `ember-brightens` 0.723 |
| `fire-kindling` | Add small sticks | `knees` | 2.08 | once | `camp`, `fire-lick`, `fire-spark`, `fire-twigs` | `grip` 0.19, `release` 0.63, `sticks-land` 0.738 |
| `fire-log` | Add larger firewood | `knees` | 3.25 | once | `camp`, `fire-billet`, `fire-lick`, `fire-spark` | `grip` 0.19, `lift` 0.39, `release` 0.63, `log-lands` 0.738 |
| `fire-stir` | Adjust burning wood with stick | `kneel` | 3.43 | once | `camp`, `fire-brand`, `fire-lick`, `fire-poker`, `fire-spark` | `touch-wood` 0.339, `roll-brand` 0.561, `withdraw` 0.781 |

<a name="category-7"></a>

## Cooking

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `cook-stir` | Stir the stew | `kneel` | 3.85 | loop | `camp`, `cookPot`, `cookSpoon`, `cookStew`, `fire-lick`, `fire-spark` | `draw spoon` 0.26, `scrape rim` 0.79 |
| `cook-add` | Add sliced roots | `kneel` | 3.3 | once | `camp`, `cookBowl`, `cookPiece`, `cookPot`, `cookStew`, `fire-lick`, `fire-spark` | `tip bowl` 0.31, `first splash` 0.52, `last splash` 0.69 |
| `cook-roast` | Turn meat over the fire | `kneel` | 4.1 | loop | `camp`, `cookForks`, `cookSpit`, `fire-lick`, `fire-spark` | `quarter turn` 0.336, `check roast` 0.64 |
| `cook-cut` | Slice a root vegetable | `stand` | 3.57 | once | `cookBlade`, `cookCrown`, `cookRoot`, `cookTable` | `cut` 0.26, `cut` 0.51, `cut` 0.76 |

<a name="category-8"></a>

## Foraging

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `pick-berries` | Gather berries | `kneel` | 2.46 | once | `forageBasket`, `forageBerries`, `forageBramble` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |
| `pick-mushroom` | Pick a mushroom | `knees` | 2.92 | once | `forageBasket`, `forageCep`, `forageEarth`, `foragePatch` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |
| `pick-herbs` | Gather low herbs | `knees` | 3.12 | once | `forageBasket`, `forageEarth`, `forageGreens`, `forageRows` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |
| `pick-apple` | Pick fruit from a branch | `stand` | 3.56 | once | `forageApple`, `forageBasket`, `forageBough`, `forageLimb` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |

<a name="category-9"></a>

## Meals

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `eat-berries` | Eat berries · Standing | `stand` | 3.65 | loop | `handful`, `single-berry` | `pinch` 0.161, `bite` 0.444, `swallow` 0.822 |
| `eat-berries-seated` | Eat berries · Seated | `bench` | 3.9785 | loop | `bench`, `handful`, `single-berry` | `pinch` 0.161, `bite` 0.444, `swallow` 0.822 |
| `eat-bread` | Bite into bread · Standing | `stand` | 4.35 | loop | `bread-heel` | `bite` 0.443, `swallow` 0.825 |
| `eat-bread-seated` | Bite into bread · Seated | `bench` | 4.7415 | loop | `bench`, `bread-heel` | `bite` 0.443, `swallow` 0.825 |
| `eat-stew` | Eat with a spoon · Standing | `stand` | 4.9 | loop | `spoonful`, `stew-bowl`, `stew-spoon` | `scoop` 0.161, `taste` 0.444, `swallow` 0.842 |
| `eat-stew-seated` | Eat with a spoon · Seated | `bench` | 5.341 | loop | `bench`, `spoonful`, `stew-bowl`, `stew-spoon` | `scoop` 0.161, `taste` 0.444, `swallow` 0.842 |
| `drink-cup` | Drink from a cup · Standing | `stand` | 4.41 | loop | `mess-cup` | `sip` 0.405, `swallow` 0.59 |
| `drink-cup-seated` | Drink from a cup · Seated | `bench` | 4.8069 | loop | `bench`, `mess-cup` | `sip` 0.405, `swallow` 0.59 |
| `drink-canteen` | Drink from a canteen · Standing | `stand` | 5.19 | loop | `travel-flask` | `sip` 0.405, `swallow` 0.59 |
| `drink-canteen-seated` | Drink from a canteen · Seated | `bench` | 5.6571 | loop | `bench`, `travel-flask` | `sip` 0.405, `swallow` 0.59 |
| `drink-stream` | Drink from cupped hands | `knees` | 5.38 | loop | `drip`, `shallows`, `sip`, `wake` | `cup water` 0.223, `sip` 0.669 |
| `fill-canteen` | Fill a canteen | `knees` | 4.12 | once | `drip`, `shallows`, `travel-flask`, `wake` | `submerge` 0.246, `lift` 0.536 |

<a name="category-10"></a>

## Rest

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `rest-bench` | Sit down on a bench | `stand` | 2.54 | once | `bench` | `knees bent` 0.45, `seat contact` 0.62, `settled` 0.85 |
| `rest-fire` | Sit down by the fire | `stand` | 3.68 | once | `camp`, `fire-lick`, `fire-spark` | `brace palm` 0.51, `settled` 0.73, `reach for warmth` 0.97 |
| `rest-ground` | Rest on the ground | `sit` | 6.48 | hold | — | `look out` 0.42, `lean back` 0.69 |
| `rest-edge` | Sit on the edge of the bed | `stand` | 2.71 | once | `bed`, `rest-wool` | `hands brace` 0.53, `seat contact` 0.62, `settled` 0.85 |
| `rest-lower` | Lie back on the bed | `edge` | 4.15 | once | `bed`, `rest-wool` | `plant hand` 0.21, `heels on bed` 0.54, `head on pillow` 0.945 |
| `rest-bed` | Sleep in bed | `sleep` | 4.98 | hold | `bed`, `rest-wool` | `inhale` 0.29, `exhale` 0.71 |
| `rest-bedroll` | Sleep on a bedroll | `sleep` | 4.42 | hold | `bedroll`, `rest-pillow` | `inhale` 0.25, `exhale` 0.75 |
| `rest-shift` | Shift in sleep | `sleep` | 3.87 | once | `bed`, `rest-wool` | `draw knee` 0.284, `roll shoulder` 0.56, `settle` 0.91 |
| `rest-wake` | Wake and rub eyes | `sleep` | 3.59 | once | `bed`, `rest-wool` | `rub eyes` 0.414, `release` 0.601, `brace palm` 0.97 |
| `rest-up` | Sit up in bed | `sleep` | 3.75 | once | `bed`, `rest-wool` | `press down` 0.223, `sit upright` 0.515, `feet planted` 0.91 |
| `rest-stretch` | Stretch after waking | `edge` | 4.17 | once | `bed`, `rest-wool` | `shoulders open` 0.32, `stretch` 0.526, `release` 0.94 |
| `rest-stand` | Stand after resting | `edge` | 3.18 | once | `bed`, `rest-wool` | `push up` 0.393, `standing` 0.794, `look ahead` 0.951 |

<a name="category-11"></a>

## Flintlock

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `gun-carry` | Carry at rest | `stand` | 4.54 | hold | `flint-rod`, `long-gun` | — |
| `gun-walk` | Walk with long gun | `walk` | 1.12 | loop | `flint-rod`, `long-gun` | `right-step` 0, `left-step` 0.5 |
| `gun-sneak` | Crouch walk with long gun | `sneak` | 1.61 | loop | `flint-rod`, `long-gun` | `right-step` 0, `left-step` 0.5 |
| `gun-raise` | Raise long gun | `stand` | 1.328 | once | `flint-rod`, `long-gun` | `lift` 0.21, `ready` 0.846 |
| `gun-shoulder` | Shoulder long gun | `stand` | 1.042 | once | `flint-rod`, `long-gun` | `stock-contact` 0.767, `settle` 0.928 |
| `gun-aim` | Aim standing | `stand` | 3.494 | hold | `flint-rod`, `long-gun` | — |
| `gun-crouch` | Aim crouching | `crouch` | 4.171 | hold | `flint-rod`, `long-gun` | — |
| `gun-breathe` | Aim with slight breathing | `stand` | 5.015 | loop | `flint-rod`, `long-gun` | `inhale` 0.331, `exhale` 0.706 |
| `gun-fire` | Fire and recoil | `stand` | 1.032 | once | `flint-rod`, `gun-flash`, `gun-smoke`, `long-gun` | `pan-flash` 0.252, `muzzle-flash` 0.303, `recoil` 0.408 |
| `gun-recover` | Recover from recoil | `stand` | 1.267 | once | `flint-rod`, `long-gun` | `realign` 0.611, `steady` 0.904 |
| `gun-lower` | Lower long gun | `stand` | 1.769 | once | `flint-rod`, `long-gun` | `unshoulder` 0.133, `lower` 0.769 |
| `gun-reload` | Reload the long gun | `stand` | 16.8 | once | `flint-rod`, `flint-wrap`, `long-gun` | `stock rests` 0.123, `lift hand` 0.258, `take rod` 0.411, `high arc` 0.566, `press` 0.716, `recover` 0.854, `settle` 0.939 |
| `gun-inspect` | Inspect the long gun | `stand` | 4.98 | once | `flint-rod`, `long-gun` | `turn to light` 0.34, `look along stock` 0.706, `lower` 0.957 |
| `gun-maintain` | Polish the long gun | `bench` | 6.44 | loop | `bench`, `flint-rag`, `flint-rod`, `long-gun` | `cloth touches` 0.145, `long stroke` 0.244, `turn stock` 0.571, `last pass` 0.827, `lift cloth` 0.921 |

<a name="category-12"></a>

## Tracking

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `track-prints` | Inspect animal tracks | `crouch` | 3.92 | once | `trailSign` | `touch print` 0.34, `trace edge` 0.55, `look ahead` 0.81 |
| `track-scrape` | Kneel over disturbed ground | `kneel` | 4.82 | once | `trailScrape`, `trailTuft` | `foot planted` 0.17, `knee down` 0.386, `brush aside` 0.65 |
| `track-horizon` | Scan the distance | `stand` | 5.89 | once | — | `shade eyes` 0.206, `focus` 0.61, `lower hand` 0.84 |
| `track-listen` | Listen cautiously | `stand` | 4.43 | once | — | `pause` 0.11, `listen` 0.418, `turn` 0.74 |

<a name="category-13"></a>

## Trapping

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `trap-set` | Set down a box trap | `knees` | 3.17 | once | `trapBox`, `trapCover` | `take weight` 0.126, `set down` 0.546, `release handles` 0.731 |
| `trap-check` | Check the box trap | `knees` | 4.59 | once | `trapBox`, `trapCover` | `grasp rail` 0.214, `lift` 0.43, `look inside` 0.614, `lower lid` 0.814 |
| `trap-reset` | Reset the box trap | `knees` | 3.92 | once | `trapBox`, `trapCover` | `take rail` 0.166, `seat cover` 0.511, `press` 0.686, `release` 0.812 |
| `trap-bait` | Place bait | `knees` | 2.98 | once | `trapBait`, `trapBox`, `trapCover` | `reach over` 0.237, `release` 0.535, `land` 0.619 |
| `trap-snare` | Set a cord snare | `knees` | 4.22 | once | `trapBrush`, `trapCord` | `spread cord` 0.224, `rest on brush` 0.495, `release` 0.709 |
| `trap-retrieve` | Lift a hare from the trap | `knees` | 4.34 | once | `hare`, `trapBox`, `trapCover` | `reach` 0.184, `support` 0.337, `lift clear` 0.565, `settle` 0.872 |
| `trap-carry` | Carry a hare | `walk` | 1.28 | loop | `hare` | `right step` 0, `left step` 0.5 |

<a name="category-14"></a>

## Field dressing

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `draw-knife` | Draw the hunting knife | `stand` | 2.1 | once | `hunting-knife`, `knife-sheath` | `grasp` 0.221, `clear sheath` 0.446 |
| `kneel-deer` | Kneel beside game · Deer | `knees` | 2.71 | once | `deer`, `hunting-knife`, `knife-sheath` | `kneel` 0.85 |
| `open-deer` | Begin skinning · Deer | `knees` | 3.26 | once | `deer`, `hunting-knife` | `set blade` 0.277, `draw free` 0.756 |
| `skin-deer` | Short skinning strokes · Deer | `knees` | 1.75 | loop | `deer`, `hunting-knife` | `set blade` 0.159, `cut` 0.598 |
| `pull-deer` | Pull the hide taut · Deer | `knees` | 2.36 | loop | `deer`, `deer-fold`, `hunting-knife` | `tension` 0.234, `release` 0.598 |
| `lift-deer` | Separate and lift pelt · Deer | `knees` | 3.9 | once | `deer`, `loose-hide` | `grasp` 0.227, `separate` 0.539, `lift` 0.84 |
| `roll-deer` | Roll the pelt · Deer | `knees` | 3.81 | once | `pelt`, `pelt-roll` | `fold` 0.182, `bundle` 0.741, `pick up` 0.94 |
| `harvest-deer` | Portion the meat · Deer | `knees` | 2.41 | loop | `deer`, `hunting-knife` | `set blade` 0.159, `portion` 0.598 |
| `gather-deer` | Gather wrapped cuts · Deer | `knees` | 3.13 | once | `deer`, `dressed-cut` | `grasp` 0.179, `lift` 0.404, `set down` 0.77 |
| `rise-deer` | Stand after dressing · Deer | `knees` | 2.81 | once | `deer`, `hunting-knife`, `knife-sheath` | `push up` 0.175, `stand` 0.939 |
| `carry-deer` | Carry rolled hide · Deer | `laden` | 1.28 | loop | `pelt-roll` | `right-step` 0, `left-step` 0.5 |
| `kneel-hare` | Kneel beside game · Hare | `knees` | 2.4661 | once | `hare`, `hunting-knife`, `knife-sheath` | `kneel` 0.85 |
| `open-hare` | Begin skinning · Hare | `knees` | 2.9666 | once | `hare`, `hunting-knife` | `set blade` 0.277, `draw free` 0.756 |
| `skin-hare` | Short skinning strokes · Hare | `knees` | 1.5925 | loop | `hare`, `hunting-knife` | `set blade` 0.159, `cut` 0.598 |
| `pull-hare` | Pull the hide taut · Hare | `knees` | 2.1476 | loop | `hare`, `hare-fold`, `hunting-knife` | `tension` 0.234, `release` 0.598 |
| `lift-hare` | Separate and lift pelt · Hare | `knees` | 3.549 | once | `hare`, `small-loose-hide` | `grasp` 0.227, `separate` 0.539, `lift` 0.84 |
| `roll-hare` | Roll the pelt · Hare | `knees` | 3.4671 | once | `small-hide`, `small-roll` | `fold` 0.182, `bundle` 0.741, `pick up` 0.94 |
| `harvest-hare` | Portion the meat · Hare | `knees` | 2.1931 | loop | `hare`, `hunting-knife` | `set blade` 0.159, `portion` 0.598 |
| `gather-hare` | Gather wrapped cuts · Hare | `knees` | 2.8483 | once | `hare`, `small-cut` | `grasp` 0.179, `lift` 0.404, `set down` 0.77 |
| `rise-hare` | Stand after dressing · Hare | `knees` | 2.5571 | once | `hare`, `hunting-knife`, `knife-sheath` | `push up` 0.175, `stand` 0.939 |
| `carry-hare` | Carry rolled hide · Hare | `laden` | 1.1648 | loop | `small-roll` | `right-step` 0, `left-step` 0.5 |

<a name="category-15"></a>

## Fishing

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `fish-tie` | Prepare the tackle | `bench` | 3.4 | once | `bench`, `fish-cord`, `fish-fly`, `fish-winder` | `loop` 0.34, `tighten` 0.79 |
| `fish-cast` | Cast the line | `stand` | 2.37 | once | `fish-cord`, `fish-cork`, `fish-pool`, `fish-ring`, `fish-shaft`, `fish-tip` | `backswing` 0.29, `release` 0.53, `splash` 0.795 |
| `fish-watch` | Watch the float standing | `stand` | 5.62 | hold | `fish-cord`, `fish-cork`, `fish-pool`, `fish-ring`, `fish-shaft`, `fish-tip` | — |
| `fish-seat` | Watch the float seated | `bench` | 6.15 | hold | `bench`, `fish-cord`, `fish-cork`, `fish-pool`, `fish-ring`, `fish-shaft`, `fish-tip` | — |
| `fish-bite` | Strike at a bite | `stand` | 1.94 | once | `fish-cord`, `fish-cork`, `fish-pool`, `fish-ring`, `fish-shaft`, `fish-tip` | `tug` 0.21, `set-hook` 0.39, `brace` 0.64 |
| `fish-haul` | Pull the line hand over hand | `stand` | 2.15 | loop | `fish-cord`, `fish-cork`, `fish-pool`, `fish-ring`, `fish-winder` | `right-grip` 0, `left-grip` 0.5 |
| `fish-land` | Land a brook trout | `stand` | 3.14 | once | `fish-cord`, `fish-pool`, `fish-ring`, `fish-trout` | `break-surface` 0.27, `lift` 0.53, `support` 0.77 |
| `fish-clean` | Clean the trout | `knees` | 2.81 | loop | `fish-board`, `fish-knife`, `fish-trout` | `scrape` 0.33, `scrape` 0.79 |

<a name="category-16"></a>

## Needlework \& hides

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `tail-sew` | Sew a running stitch | `bench` | 2.79 | loop | `bench`, `tailCloth`, `tailKit`, `tailNeedle`, `tailThread` | `pierce fold` 0.173, `pass through` 0.265, `draw taut` 0.612 |
| `tail-repair` | Patch a torn coat | `bench` | 4.24 | once | `bench`, `tailCoat`, `tailKit`, `tailNeedle`, `tailThread` | `pierce patch` 0.117, `stitch` 0.179, `pull thread` 0.411, `inspect seam` 0.834 |
| `tail-leather` | Work leather with an awl | `knees` | 3.36 | once | `tailAwl`, `tailBlock`, `tailPouch` | `pierce leather` 0.223, `withdraw` 0.381, `next hole` 0.665 |
| `tail-scrape` | Scrape a hide | `stand` | 2.18 | loop | `tailBeam`, `tailFlesher`, `tailHide` | `press edge` 0.141, `draw down` 0.49, `lift blade` 0.63 |
| `tail-stretch` | Stretch a hide on a frame | `stand` | 4.22 | once | `tailCord`, `tailHide`, `tailRack` | `grasp edge` 0.204, `stretch` 0.476, `hold tension` 0.677, `let go` 0.811 |
| `tail-rope` | Tie a rope around a bedroll | `knees` | 3.66 | once | `tailBundle`, `tailCord`, `tailKnot` | `cross ends` 0.227, `tuck` 0.468, `cinch` 0.696, `release` 0.825 |

<a name="category-17"></a>

## Bandaging

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `tail-arm` | Bandage a forearm | `stand` | 4.64 | once | `tailRoll`, `tailStrip` | `place dressing` 0.179, `wrap wrist` 0.476, `press end` 0.812 |
| `tail-leg` | Bandage a lower leg | `bench` | 5.14 | once | `bench`, `tailRest`, `tailRoll`, `tailStrip` | `brace knee` 0.179, `wrap shin` 0.485, `press end` 0.812 |

<a name="category-18"></a>

## Workshop

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `shop-whittle` | Whittle wood with a knife | `bench` | 1.662 | loop | `bench`, `hunting-knife`, `shop-shaving`, `shop-twig` | `bite` 0.167, `peel` 0.486 |
| `shop-carve` | Carve a wooden spoon | `bench` | 3.659 | loop | `bench`, `hunting-knife`, `shop-shaving`, `shop-spoon` | `cut` 0.261, `turn` 0.4, `scoop` 0.639 |
| `shop-knife` | Sharpen a blade with a whetstone | `bench` | 2.157 | loop | `bench`, `hunting-knife`, `shop-stone` | `heel` 0.119, `tip` 0.648 |
| `shop-axe` | Sharpen an axe | `stand` | 2.57 | loop | `axe`, `shop-bench`, `shop-stone` | `heel` 0, `toe` 0.5 |
| `shop-plane` | Work at the crafting bench | `stand` | 1.98 | loop | `shop-bench`, `shop-board`, `shop-plane`, `shop-shaving` | `plane-bites` 0.106, `stroke-end` 0.558, `lift` 0.637 |
| `shop-hammer` | Hammer a nail | `stand` | 2.406 | once | `shop-bench`, `shop-hammer`, `shop-joint`, `shop-nail` | `backswing` 0.104058, `tap` 0.171174, `backswing` 0.40746, `drive` 0.48838, `backswing` 0.761482, `seat` 0.851446 |
| `shop-saw` | Saw timber | `stand` | 1.337 | loop | `shop-dust`, `shop-saw`, `shop-trestles` | `push` 0, `draw` 0.5 |

<a name="category-19"></a>

## Farming

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `dig-spade` | Dig with a spade | `stand` | 2.73 | once | `farm-bed`, `farm-pebble`, `farm-spade` | `Set blade` 0.32, `Boot on tread` 0.47, `Drive` 0.635, `Pry loose` 0.94 |
| `move-soil` | Lift and deposit soil | `stand` | 2.52 | once | `farm-bed`, `farm-clod`, `farm-pebble`, `farm-spade` | `Lift` 0.081, `Turn` 0.446, `Tip` 0.657, `Land` 0.807 |
| `hoe` | Hoe a furrow | `stand` | 1.97 | loop | `farm-bed`, `farm-clod`, `farm-hoe`, `farm-pebble` | `Raise` 0.27, `Strike earth` 0.43, `Pull through` 0.752 |
| `rake` | Rake the bed | `stand` | 2.37 | loop | `farm-bed`, `farm-clod`, `farm-rake` | `Reach` 0.316, `Set tines` 0.447, `Level soil` 0.858 |
| `sow-seeds` | Sow seeds by hand | `knees` | 2.7 | once | `farm-bed`, `farm-pouch`, `farm-seed`, `farm-sprout` | `Pinch seeds` 0.21, `Scatter` 0.465, `Seed deposit` 0.544, `Last seed lands` 0.841 |
| `transplant` | Plant a seedling | `knees` | 3.05 | once | `farm-bed`, `farm-clod`, `farm-sprout` | `Plant` 0.447, `Release` 0.493, `Press soil` 0.65 |
| `weed` | Pull weeds | `knees` | 1.93 | once | `farm-bed`, `farm-pebble`, `farm-weed` | `Grasp` 0.33, `Uproot` 0.419, `Clear soil` 0.584 |
| `harvest-roots` | Harvest root crops | `knees` | 2.89 | once | `farm-bed`, `farm-pebble`, `farm-root` | `Grasp leaves` 0.303, `Loosen` 0.405, `Pull` 0.556, `Lift clear` 0.783 |
| `harvest-grain` | Gather ripe grain | `stand` | 2.72 | once | `farm-bed`, `farm-grain`, `farm-stubble` | `Gather stalks` 0.318, `Snap stems` 0.47, `Cradle sheaf` 0.828 |
| `sickle` | Cut grain with a sickle | `stand` | 2.39 | once | `farm-bed`, `farm-grain`, `farm-sickle`, `farm-stubble` | `Hold stalks` 0.318, `Hook` 0.418, `Cut` 0.562, `Lift sheaf` 0.828 |

<a name="category-20"></a>

## Farm chores

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `lift-pail` | Lift a bucket | `stand` | 2.35 | once | `farm-pail`, `pail-water` | `grasp` 0.347, `lift` 0.432 |
| `carry-pail` | Carry a full bucket | `laden` | 1.37 | loop | `farm-pail`, `pail-water` | `right-step` 0, `left-step` 0.5 |
| `pour-pail` | Pour water into a tub | `stand` | 3.76 | once | `open-pail`, `pail-bail`, `pail-water`, `wash-tub`, `water-bead` | `pour` 0.288, `splash` 0.406, `empty` 0.748 |
| `water-crops` | Water the kitchen garden | `stand` | 4.35 | once | `damp-soil`, `kitchen-greens`, `open-pail`, `pail-bail`, `pail-water`, `water-bead` | `pour` 0.288, `water roots` 0.406, `empty` 0.748 |
| `scatter-feed` | Scatter grain for hens | `stand` | 2.73 | once | `grain-pouch`, `hen-head`, `seed-grain`, `yard-hen` | `scoop` 0.22, `scatter` 0.501, `peck` 0.73 |
| `milk-cow` | Milk a cow | `knees` | 1.79 | loop | `cow-tail`, `cow-teat`, `milk-cow`, `milk-draw`, `open-pail`, `pail-milk` | `right squeeze` 0.161, `left squeeze` 0.661 |

<a name="category-21"></a>

## Objects

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `door-open` | Open the door | `stand` | 2.29 | once | `obj-door`, `obj-post` | `grasp` 0.18, `open` 0.77, `release` 0.84 |
| `door-close` | Close the door | `stand` | 2.07 | once | `obj-door`, `obj-post` | `grasp` 0.18, `shut` 0.77, `release` 0.84 |
| `chest-open` | Open the chest | `knees` | 2.55 | once | `obj-chest`, `obj-lid` | `grasp` 0.18, `open` 0.77, `release` 0.84 |
| `chest-close` | Close the chest | `knees` | 2.33 | once | `obj-chest`, `obj-lid` | `grasp` 0.18, `shut` 0.77, `release` 0.84 |
| `pick-ground` | Pick up a jug from the ground | `stand` | 2.54 | once | `obj-jug` | `grasp` 0.4, `lift-clear` 0.59 |
| `pick-waist` | Pick up a jug at waist height | `stand` | 1.81 | once | `obj-jug`, `obj-table` | `grasp` 0.4, `lift-clear` 0.59 |
| `reach-high` | Reach for a jug on a high shelf | `stand` | 2.25 | once | `obj-jug`, `obj-shelf` | `grasp` 0.4, `lift-clear` 0.59 |
| `set-table` | Set a crate on the table | `stand` | 2.18 | once | `crate`, `obj-table` | `set-down` 0.51, `release` 0.63 |
| `set-ground` | Set a crate on the ground | `stand` | 2.85 | once | `crate` | `set-down` 0.51, `release` 0.63 |
| `bag-reach` | Reach into a travel bag | `kneel` | 2.92 | once | `obj-pack` | `brace` 0.218, `reach-in` 0.421, `withdraw` 0.76 |
| `gear-draw` | Retrieve a belt knife | `stand` | 1.92 | once | `obj-knife`, `obj-sheath` | `grasp` 0.24, `clear` 0.53 |
| `gear-stow` | Sheathe the belt knife | `stand` | 2.21 | once | `obj-knife`, `obj-sheath` | `align` 0.47, `sheathe` 0.76 |
| `journal-read` | Read a journal | `bench` | 6.36 | once | `bench`, `obj-journal`, `obj-page` | `grasp-page` 0.432, `turn-page` 0.674 |
| `map-unfold` | Unfold and examine a map | `stand` | 4.81 | once | `obj-chart-a`, `obj-chart-b`, `obj-chart-c`, `obj-chart-d` | `grasp-fold` 0.175, `unfold` 0.517, `trace-route` 0.813 |

<a name="category-22"></a>

## Lantern

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `lantern-hold` | Hold a candle lantern | `stand` | 3.42 | hold | `candle-light`, `lantern` | — |
| `lantern-walk` | Walk with a lantern | `walk` | 0.894 | loop | `candle-light`, `lantern` | `right-step` 0, `left-step` 0.5 |
| `lantern-raise` | Raise the lantern to look | `stand` | 4.88 | once | `candle-light`, `lantern` | `raise` 0.47, `scan` 0.656, `lower` 0.968 |
| `lantern-light` | Light the candle with a taper | `stand` | 3.94 | once | `candle-light`, `lantern`, `rush-taper`, `taper-tip` | `wick contact` 0.54, `catch` 0.625 |
| `lantern-snuff` | Blow out the lantern | `stand` | 3.26 | once | `candle-light`, `lantern`, `wick-smoke` | `blow` 0.528, `dark` 0.618 |

<a name="category-23"></a>

## Cold

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `cold-mild` | Shiver slightly | `stand` | 3.58 | loop | — | `first chill` 0.21, `second chill` 0.714 |
| `cold-severe` | Shiver uncontrollably | `stand` | 2.86 | loop | — | `clench` 0.21, `ease` 0.46, `tremble` 0.714 |
| `cold-rub` | Rub arms for warmth | `stand` | 3.44 | loop | — | `upper arm` 0.118, `forearm` 0.231, `last stroke` 0.857 |
| `cold-cup` | Breathe into cupped hands | `stand` | 4.32 | once | `cold-mist` | `cup palms` 0.21, `exhale` 0.315, `exhale again` 0.623 |
| `cold-brush` | Brush snow off clothing | `stand` | 3.56 | once | `coat-snow` | `shoulder` 0.206, `sleeve` 0.39, `coat` 0.571, `hem` 0.826 |
| `cold-hunch` | Hunch against icy wind | `stand` | 4.1 | loop | — | `tuck chin` 0.231, `draw in` 0.61 |

<a name="category-24"></a>

## Weather

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `weather-wind` | Shield face from wind | `stand` | 3.62 | once | — | `deflect gust` 0.197, `second gust` 0.527 |
| `weather-lean` | Lean into strong wind | `stand` | 3.18 | loop | — | `brace` 0.158, `lull` 0.466, `lean in` 0.624 |
| `weather-rain` | React to heavy rain | `stand` | 3.54 | once | — | `look up` 0.184, `cover head` 0.389, `uncover` 0.729 |
| `weather-wipe` | Wipe rain from face | `stand` | 2.09 | once | — | `brow` 0.276, `cheek` 0.647, `flick` 0.827 |
| `weather-sun` | Shield eyes from bright sun | `stand` | 4.31 | once | — | `shade eyes` 0.241, `scan horizon` 0.632 |

<a name="category-25"></a>

## Expression

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `gesture-look` | Look around | `stand` | 4.98 | once | — | `glance right` 0.127, `look back` 0.592 |
| `gesture-examine` | Examine surroundings | `stand` | 5.43 | once | — | `notice` 0.169, `peer closer` 0.487, `follow trail` 0.667 |
| `gesture-equipment` | Adjust satchel strap | `stand` | 3.28 | once | — | `grip strap` 0.223, `heft` 0.37, `settle bag` 0.611 |
| `gesture-clothing` | Straighten clothing | `stand` | 3.37 | once | — | `collar` 0.236, `reach hem` 0.591, `tug` 0.706 |
| `gesture-yawn` | Yawn | `stand` | 4.35 | once | — | `cover mouth` 0.316, `inhale` 0.454, `sigh` 0.818 |
| `gesture-cough` | Cough | `stand` | 2.24 | once | — | `cough` 0.296, `cough again` 0.537, `recover` 0.7 |
| `gesture-scratch` | Scratch head | `stand` | 2.83 | once | — | `touch hair` 0.255, `scratch` 0.516, `release` 0.735 |
| `gesture-stretch` | Stretch overhead | `stand` | 5.4 | once | — | `reach up` 0.32, `bend left` 0.442, `bend right` 0.636 |
| `gesture-shift` | Shift weight | `stand` | 4.79 | loop | — | `raise heel` 0.296, `settle right` 0.697 |
| `gesture-hips` | Rest hands on hips | `stand` | 5.72 | loop | — | `look left` 0.212, `look right` 0.734 |

<a name="category-26"></a>

## Exertion

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `wipe-brow` | Wipe sweat from forehead | `stand` | 2.64 | once | — | `temple` 0.37 |
| `catch-breath` | Catch breath | `stand` | 4.31 | loop | — | `inhale` 0.168 |
| `hands-knees` | Lean on knees | `stand` | 5.83 | once | — | `brace knees` 0.31 |
| `ease-shoulders` | Stretch a tired shoulder | `stand` | 3.81 | once | — | `hold stretch` 0.494 |
| `ease-load` | Straighten after a heavy load | `stand` | 3.94 | once | — | `arch back` 0.404 |
