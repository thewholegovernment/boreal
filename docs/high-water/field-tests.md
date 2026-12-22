# High Water field report

[Field guide](README.md) · [Gallery](gallery) · [Research](research.md) · [Initial plan](plan.md)

## Scale and time

The bounds are 2,000 × 2,400 metres, **4.8 km² including water and impassable faces**. The survey and East Hollow use those bounds too. The [survey](../survey) reported 2,180 m in 1,012 s, about 455 game minutes. With ordinary survival settings, one real second advances 0.45 game minutes. A whole day lasts 53 minutes 20 seconds. The old cabin connection is still a timed journey between scenes. Everything between the High Water sign, the upper river and Alderwick can be walked continuously.

The controller covered the following distances on a clear day, starting at the portage at 06:00 with ordinary starting gear. The three legs ran consecutively. Distance is horizontal ground travel, summed from successive player positions. These are stepped simulations through the actual controller at 20 Hz with the 3× option and periodic renders. The real-time columns are conversions assuming the game keeps up, excluding pauses and initial loading.

| Leg | Walked | Map estimate | Game clock | At 1× | At 3× |
| --- | ---: | ---: | ---: | ---: | ---: |
| Portage to Alderwick via Fir Cathedral | 1,845 m | 6 h 22 | 6 h 22 | 14 m 09 s | 4 m 43 s |
| Alderwick to Portage via Sawyers’ Bridge and the ford | 1,306 m | 4 h 24 | 4 h 27 | 9 m 53 s | 3 m 18 s |
| Portage to Three Sisters | 917 m | 3 h 19 | 3 h 24 | 7 m 33 s | 2 m 31 s |

The first walk crested at 69.7 m. The lower return peaked at 11.1 m. The stair reached 104.1 m before settling at about 98 m. By the third arrival hunger was at 68 and thirst at 82 on the 100-point need scales. A lightly equipped walker can still make good distance before needing relief. A comfortable same-day trip to town and back is possible by the short route. Exploring both shores, fishing or bringing a heavy load changes that calculation. There is no mandatory overnight gate.

**Cabin to inn and back.** A separate run started at home at 08:00 with clear weather held at 15°C. It used keyboard steering to reach the sign, the standard 105-minute walk, the atlas west to White Meadow, a short detour on foot to gather three sticks and tinder, then the freight road to the inn. The player ate dried venison and drank around 16:30, slept eight hours, ate and drank again, crossed Sawyers’ Bridge in the dark and returned to the cabin woods at 06:53. Health stayed at 100. The pack held five sticks, including the original two. The clock advanced 1,373 game minutes. No relocation or supply spawn was used on that run.

## Survival and navigation checks

- The Long Lake fixture staged starting points and mild weather. Filled a canteen, caught trout, cleaned it, pitched canvas, lit and fed a fire, boiled water, cooked, cached bread, ate, drank and slept. Loaded a distant set of tiles, returned, reloaded the document, checked camp coordinates, withdrew the bread, advanced rest and meals, slept a second night, packed the camp and saved again. Total simulated time was 1,948 minutes. An early build incorrectly returned fresh remote loads to Portage. The restore check now uses terrain before the worker has streamed the new scene.
- Gathered mushrooms and branches, felled and bucked a spruce and carried a log. Interrupted work produced no premature reward. After eviction and a fresh document the second log retained its position, approach and harvest state. A hare at Hazel gap left running prints which survived a journal reload.
- Tested a naturally spawned White Meadow buck with staged kit, weather and approach. Saved after the shot, walked to the carcass and interrupted dressing. The completed attempt took 38 game minutes and yielded five portions and one hide once. Reloading retained the result.
- Walked from the green through the inn doorway and used the touch sleep menu in rain. After eight hours wetness was still zero and fatigue had fallen from ten to zero. Walked outside again. The southern flood test crossed the bridge with the level above 0.92 and canceled the 3× walk by steering. Returning to a flooded mid-channel save allowed retreat to the nearer bank.
- A continuous keyboard traverse off the trail in White Meadow covered 134 m and 27 minutes through staged heavy rain, fog, darkness and snow. Both route buttons stayed disabled away from a trail. The atlas list, freight selection and button hit areas were checked at 360×640, 390×844, 667×375, 844×390 and 915×412 with touch emulation.
- 100,404 probes across 680 outer tiles checked 11 new routes, 30 wildlife paths, nine rod positions, six trapping sites and shelter approaches. Tested wet and dry routing, actual generated obstacles and shared mesh edges. These are samples. They cannot prove every off-trail position is reachable. Regression checks included the original 982 m of crossing loops, ford retreats, the post shelter, home trail, field camp, food, wildlife, trapline, windfalls, 15/120 Hz survival and save migrations from v1–9.

## Rendering and performance

The browser checks used Debian Chromium 156, WebGL 2 with ANGLE SwiftShader in the cloud. Measurements from the staged scene captures include the terrain under open maps. These are renderer counts from individual frames, with different locations at each size. They are not frame rates or matched device comparisons.

| Viewport and preset | Views | Draw calls, range | Median triangles | Maximum triangles |
| --- | ---: | ---: | ---: | ---: |
| 1024×576 desktop, high | 78 | 41–96 | 143,456 | 342,089 |
| 844×390 emulated touch, balanced | 10 | 44–100 | 131,360 | 255,300 |
| 390×844 emulated touch, balanced | 8 | 36–79 | 122,414 | 177,045 |

The browser walk never exceeded 36 resident outer tiles. The original crossing is retained separately. The tile profiler used the production generation handler in a Node 24.22.3 worker on an Intel Xeon Platinum 8573C with four logical CPUs available. After warming each area it ran three interleaved fills per area, 108 tiles per location. CPU time ends at message submission. Buffer totals count the transferred geometry arrays only. They exclude JavaScript objects, transfer latency, village assembly, collision updates, the old crossing, GPU copies and rendering.

| Location | Median tile CPU | 95th percentile | Trees in window | Buffers in window |
| --- | ---: | ---: | ---: | ---: |
| Fir Cathedral interior | 28 ms | 59.7 ms | 1,570 | 19.84 MiB |
| Alderwick green | 12 ms | 29.2 ms | 41 | 4.84 MiB |
| Three Sisters | 24 ms | 67.8 ms | 232 | 19.58 MiB |
| Beaver Flats ford | 24 ms | 66.4 ms | 225 | 19.34 MiB |

**No physical phone frame rate or sustained memory test was performed.** A local worker fallback can stall low-end browsers. A fresh remote load may briefly wait for safe terrain. The 1.35 MB minified main JavaScript bundle still produces Vite's large chunk warning.

## What needs another pass

- The most convincing depth is at Slate Falls, the upper gorge and the granite cuts. Gentle uplands and the long connections between designed sites can flatten out. Some forest floors become hard to read when crowns overlap away from the trails. Observe players wandering in the dark before increasing vegetation or fade.
- The river and pond network uses a common water datum with local rapids, a separate shelf cascade and stage-driven flooding. Islands are scenery with no boat passage. Wetland drag, exposure and the three rising fords provide seasonal route pressure. Deep ice remains unsafe. The far perimeter stops at the survey bounds.
- Hunting, fishing and trapping use discrete ranges, pools and runs. Distant resources use a sparse harvest ledger. Cut timber and gathered outer patches stay used. The older managed windfall and kindling renewal sites remain concentrated near home and the portage. Track depletion on long saves before changing their slow renewal rate.
- Alderwick's streets and two public rooms can be explored. Most buildings are exteriors. No new population, services or trade run there. Watch whether a first-time visitor can find the bed without a marker.
- Repeat a loaded walk to the inn and an unguided trip home under worsening weather on real phones. Measure frame times, memory after repeated round trips, first visible tile latency and the village approach. The routes have been exercised programmatically. Long-term enjoyment, navigation by memory and several hours of unaided human play remain open questions.

## Reproduction

Run `npm ci`, `npm run build` and `npm run preview -- --host 127.0.0.1 --port 4193`. From another shell run the following. The new browser tests use a separate test save and the stepped production controller. Set `CHROME` or `URL` if the executable or site differs.

```sh
node tests/high-ecology.mjs
node tests/high-profile.mjs
node tests/high-walk.mjs
node tests/high-walk.mjs --overnight
node tests/high-inn.mjs
node tests/high-camp.mjs
node tests/high-resources.mjs
node tests/high-hunt.mjs
node tests/high-weather.mjs
node tests/high-mobile.mjs
```

Use `OUT=/tmp/views node tests/high-gallery.mjs` for the staged desktop gallery. Append space-separated scene names for selected views. Set `MOBILE=1 W=390 H=844 PREFIX=portrait-` or `MOBILE=1 W=844 H=390 PREFIX=wide-` for touch framing. The camp, resources and hunt tests also accept `OUT` for action captures.
