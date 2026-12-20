# Animation catalog

133 clips in 15 categories, 107 distinct props and 297 event cues.

Durations use seconds at normal speed. Event times run from 0 at the start to 1 at the end.
Prop IDs come from sampling the default equipment at every cue and at 25 equal intervals.
Run `node tests/catalog.mjs` after changing clips to refresh this file.

- [Postures](#category-1) (13)
- [Movement](#category-2) (9)
- [Fishing](#category-3) (8)
- [Field dressing](#category-4) (21)
- [Tracking](#category-5) (4)
- [Trapping](#category-6) (7)
- [Flintlock](#category-7) (14)
- [Rest](#category-8) (12)
- [Cooking](#category-9) (4)
- [Foraging](#category-10) (4)
- [Meals](#category-11) (12)
- [Keeping warm](#category-12) (5)
- [Fire tending](#category-13) (6)
- [Firewood](#category-14) (6)
- [Woodcutting](#category-15) (8)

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

<a name="category-4"></a>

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
| `roll-hare` | Roll the pelt · Hare | `knees` | 3.4671000000000003 | once | `small-hide`, `small-roll` | `fold` 0.182, `bundle` 0.741, `pick up` 0.94 |
| `harvest-hare` | Portion the meat · Hare | `knees` | 2.1931000000000003 | loop | `hare`, `hunting-knife` | `set blade` 0.159, `portion` 0.598 |
| `gather-hare` | Gather wrapped cuts · Hare | `knees` | 2.8483 | once | `hare`, `small-cut` | `grasp` 0.179, `lift` 0.404, `set down` 0.77 |
| `rise-hare` | Stand after dressing · Hare | `knees` | 2.5571 | once | `hare`, `hunting-knife`, `knife-sheath` | `push up` 0.175, `stand` 0.939 |
| `carry-hare` | Carry rolled hide · Hare | `laden` | 1.1648 | loop | `small-roll` | `right-step` 0, `left-step` 0.5 |

<a name="category-5"></a>

## Tracking

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `track-prints` | Inspect animal tracks | `crouch` | 3.92 | once | `trailSign` | `touch print` 0.34, `trace edge` 0.55, `look ahead` 0.81 |
| `track-scrape` | Kneel over disturbed ground | `kneel` | 4.82 | once | `trailScrape`, `trailTuft` | `foot planted` 0.17, `knee down` 0.386, `brush aside` 0.65 |
| `track-horizon` | Scan the distance | `stand` | 5.89 | once | — | `shade eyes` 0.206, `focus` 0.61, `lower hand` 0.84 |
| `track-listen` | Listen cautiously | `stand` | 4.43 | once | — | `pause` 0.11, `listen` 0.418, `turn` 0.74 |

<a name="category-6"></a>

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

<a name="category-7"></a>

## Flintlock

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `gun-reload` | Reload the long gun | `stand` | 16.8 | once | `flint-rod`, `flint-wrap`, `long-gun` | `stock rests` 0.123, `lift hand` 0.258, `take rod` 0.411, `high arc` 0.566, `press` 0.716, `recover` 0.854, `settle` 0.939 |
| `gun-inspect` | Inspect the long gun | `stand` | 4.98 | once | `flint-rod`, `long-gun` | `turn to light` 0.34, `look along stock` 0.706, `lower` 0.957 |
| `gun-maintain` | Polish the long gun | `bench` | 6.44 | loop | `bench`, `flint-rag`, `flint-rod`, `long-gun` | `cloth touches` 0.145, `long stroke` 0.244, `turn stock` 0.571, `last pass` 0.827, `lift cloth` 0.921 |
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

<a name="category-8"></a>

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

<a name="category-9"></a>

## Cooking

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `cook-stir` | Stir the stew | `kneel` | 3.85 | loop | `camp`, `cookPot`, `cookSpoon`, `cookStew`, `fire-lick`, `fire-spark` | `draw spoon` 0.26, `scrape rim` 0.79 |
| `cook-add` | Add sliced roots | `kneel` | 3.3 | once | `camp`, `cookBowl`, `cookPiece`, `cookPot`, `cookStew`, `fire-lick`, `fire-spark` | `tip bowl` 0.31, `first splash` 0.52, `last splash` 0.69 |
| `cook-roast` | Turn meat over the fire | `kneel` | 4.1 | loop | `camp`, `cookForks`, `cookSpit`, `fire-lick`, `fire-spark` | `quarter turn` 0.336, `check roast` 0.64 |
| `cook-cut` | Slice a root vegetable | `stand` | 3.57 | once | `cookBlade`, `cookCrown`, `cookRoot`, `cookTable` | `cut` 0.26, `cut` 0.51, `cut` 0.76 |

<a name="category-10"></a>

## Foraging

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `pick-berries` | Gather berries | `kneel` | 2.46 | once | `forageBasket`, `forageBerries`, `forageBramble` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |
| `pick-mushroom` | Pick a mushroom | `knees` | 2.92 | once | `forageBasket`, `forageCep`, `forageEarth`, `foragePatch` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |
| `pick-herbs` | Gather low herbs | `knees` | 3.12 | once | `forageBasket`, `forageEarth`, `forageGreens`, `forageRows` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |
| `pick-apple` | Pick fruit from a branch | `stand` | 3.56 | once | `forageApple`, `forageBasket`, `forageBough`, `forageLimb` | `grasp` 0.31, `pluck` 0.43, `release` 0.78, `basket` 0.9 |

<a name="category-11"></a>

## Meals

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `eat-berries` | Eat berries · Standing | `stand` | 3.65 | loop | `handful`, `single-berry` | `pinch` 0.161, `bite` 0.444, `swallow` 0.822 |
| `eat-berries-seated` | Eat berries · Seated | `bench` | 3.9785000000000004 | loop | `bench`, `handful`, `single-berry` | `pinch` 0.161, `bite` 0.444, `swallow` 0.822 |
| `eat-bread` | Bite into bread · Standing | `stand` | 4.35 | loop | `bread-heel` | `bite` 0.443, `swallow` 0.825 |
| `eat-bread-seated` | Bite into bread · Seated | `bench` | 4.7415 | loop | `bench`, `bread-heel` | `bite` 0.443, `swallow` 0.825 |
| `eat-stew` | Eat with a spoon · Standing | `stand` | 4.9 | loop | `spoonful`, `stew-bowl`, `stew-spoon` | `scoop` 0.161, `taste` 0.444, `swallow` 0.842 |
| `eat-stew-seated` | Eat with a spoon · Seated | `bench` | 5.341000000000001 | loop | `bench`, `spoonful`, `stew-bowl`, `stew-spoon` | `scoop` 0.161, `taste` 0.444, `swallow` 0.842 |
| `drink-cup` | Drink from a cup · Standing | `stand` | 4.41 | loop | `mess-cup` | `sip` 0.405, `swallow` 0.59 |
| `drink-cup-seated` | Drink from a cup · Seated | `bench` | 4.806900000000001 | loop | `bench`, `mess-cup` | `sip` 0.405, `swallow` 0.59 |
| `drink-canteen` | Drink from a canteen · Standing | `stand` | 5.19 | loop | `travel-flask` | `sip` 0.405, `swallow` 0.59 |
| `drink-canteen-seated` | Drink from a canteen · Seated | `bench` | 5.657100000000001 | loop | `bench`, `travel-flask` | `sip` 0.405, `swallow` 0.59 |
| `drink-stream` | Drink from cupped hands | `knees` | 5.38 | loop | `drip`, `shallows`, `sip`, `wake` | `cup water` 0.223, `sip` 0.669 |
| `fill-canteen` | Fill a canteen | `knees` | 4.12 | once | `drip`, `shallows`, `travel-flask`, `wake` | `submerge` 0.246, `lift` 0.536 |

<a name="category-12"></a>

## Keeping warm

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `fire-kneel` | Kneel beside fire | `stand` | 2.67 | once | `camp`, `fire-lick`, `fire-spark` | `step` 0.32, `knee-down` 0.79 |
| `fire-sit` | Sit beside fire | `stand` | 4.93 | once | `camp`, `fire-lick`, `fire-spark` | `brace` 0.419, `seated` 0.663, `settle` 0.85 |
| `fire-palms` | Hold hands toward fire | `stand` | 4.13 | hold | `camp`, `fire-lick`, `fire-spark` | `palms-in` 0.374, `ease-back` 0.81 |
| `fire-rub` | Rub hands together | `stand` | 2.68 | loop | `camp`, `fire-lick`, `fire-spark` | `rub` 0.1875, `rub` 0.5625 |
| `fire-crouch` | Warm hands crouching | `crouch` | 5.26 | hold | `camp`, `fire-lick`, `fire-spark` | `warm-left` 0.282, `warm-right` 0.736 |

<a name="category-13"></a>

## Fire tending

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `fire-tinder` | Prepare tinder | `knees` | 3.36 | loop | `fire-nest`, `fire-shaving` | `pinch` 0.24, `strip` 0.43, `lay-tinder` 0.67 |
| `fire-flint` | Strike flint and steel | `knees` | 2.31 | once | `fire-flint`, `fire-nest`, `fire-spark`, `fire-steel` | `set-flint` 0.22, `steel-contact` 0.458, `catch` 0.735 |
| `fire-blow` | Blow gently on tinder | `knees` | 3.91 | loop | `fire-lick`, `fire-nest`, `fire-spark` | `inhale` 0.216, `exhale` 0.491, `ember-brightens` 0.723 |
| `fire-kindling` | Add small sticks | `knees` | 2.08 | once | `camp`, `fire-lick`, `fire-spark`, `fire-twigs` | `grip` 0.19, `release` 0.63, `sticks-land` 0.738 |
| `fire-log` | Add larger firewood | `knees` | 3.25 | once | `camp`, `fire-billet`, `fire-lick`, `fire-spark` | `grip` 0.19, `lift` 0.39, `release` 0.63, `log-lands` 0.738 |
| `fire-stir` | Adjust burning wood with stick | `kneel` | 3.43 | once | `camp`, `fire-brand`, `fire-lick`, `fire-poker`, `fire-spark` | `touch-wood` 0.339, `roll-brand` 0.561, `withdraw` 0.781 |

<a name="category-14"></a>

## Firewood

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `pick-branches` | Gather fallen branches | `stand` | 3.45 | once | `wood-branch`, `wood-fork` | `Grasp branch` 0.32, `Lift branch` 0.37, `Grasp fork` 0.52, `Lift fork` 0.57 |
| `lift-log` | Lift a log | `stand` | 3.6 | once | `wood-log` | `Grip bark` 0.34, `Lift off` 0.43, `Clear knees` 0.72, `Settle load` 0.92 |
| `shoulder-log` | Carry a log on one shoulder | `walk` | 1.24 | loop | `wood-log` | `Right step` 0, `Left step` 0.5 |
| `carry-firewood` | Carry an armful of firewood | `laden` | 1.42 | loop | `wood-armful` | `Right step` 0, `Left step` 0.5 |
| `place-round` | Set log on chopping block | `stand` | 2.94 | once | `wood-block`, `wood-round` | `Set down` 0.53, `Release` 0.63 |
| `stack-firewood` | Stack firewood | `stand` | 3.12 | once | `wood-billet`, `wood-rick` | `Align billet` 0.48, `Nest in stack` 0.6, `Release` 0.69 |

<a name="category-15"></a>

## Woodcutting

| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |
| --- | --- | --- | --- | --- | --- | --- |
| `draw-axe` | Unsling axe | `stand` | 1.6 | once | `axe` | `grasp` 0.27 |
| `axe-rest` | Axe at rest | `stand` | 3.2 | loop | `axe` | — |
| `axe-walk` | Walk with axe | `walk` | 0.76 | loop | `axe` | — |
| `chop` | Felling cut | `stand` | 1.65 | loop | `axe`, `chip`, `hemlock`, `notch` | `wood-impact` 0.578, `chips` 0.607, `recover` 0.884 |
| `alternate` | Open a felling notch | `stand` | 3.18 | loop | `axe`, `chip`, `hemlock`, `notch` | `top-cut` 0.289, `under-cut` 0.7889999999999999 |
| `split` | Split firewood | `stand` | 1.92 | loop | `axe`, `chip`, `felledBlock`, `roundWood` | `wood-impact` 0.578, `chips` 0.607, `recover` 0.884 |
| `trim` | Trim branches | `stand` | 1.05 | loop | `brushLimb`, `chip`, `felledBlock`, `hatchet` | `wood-impact` 0.578, `chips` 0.607, `recover` 0.884 |
| `stow-axe` | Stow axe | `stand` | 1.6 | once | `axe` | `release` 0.73 |
