# High Water

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Survival guide](../survival) · [How the regions share a clock](../../ARCHITECTURE.md#travel-between-regions)

On a clear morning the crossing is only a few strides wide. If the river rises while you sleep, the shortest way back may be underwater.

![Two bands of red ochre mark the ford](ford.jpg)

## Finding the trail

Continue your journey or start in September. Take a drink, your fire steel, tinder, kindling and some split wood. From the cabin follow the path east across the wooden bridge. Look for ochre cloth on the post just beyond the end of the rail. Stand beside it, press **E** then **1**, or tap **Read trail sign** and **Walk to High Water**. You can still walk past the post to the old lookout.

| Beyond the cabin bridge | At the sign |
| --- | --- |
| ![Where to stop](post.jpg) | ![Confirm the trip and read the trail](trail.jpg) |
| **The connecting walk** | **The way home** |
| ![Passage of time](journey.jpg) | ![Westbound sign at the edge of the new woods](arrival.jpg) |

The connecting walk takes 105 game minutes with a light pack. A heavier pack slows you down. The clock, hunger, thirst, fatigue, temperature and fuel keep running. Stopping costs the time already spent and leaves you at the departure post. On the outward trip, severe hunger, thirst or cold can stop the walk automatically. Once you arrive, walk east toward the fork. The near cache starts empty. Leave something there to collect on your way home.

## A dangerous walk home

Both signs check the length of the walk, your condition, your load and the weather along the way. A warning names the danger and suggests what to do. Reading it costs no game time. **Stay here** is the first choice on a warning. Press **1**, press **Enter** without selecting another option, or tap to stay.

![Hunger warning at the west sign at noon on day nine](risk.jpg)

At the western post in High Water, tap **Risk the walk home** or press **2** to keep going through hunger, thirst or cold. All three can worsen on the way. Exhaustion saps your strength. If exposure lasts long enough, you can lose health or die before reaching the bridge. Even after a successful trip, you still have to walk across the bridge to the cabin.

You can stop at any point. The choice only applies to this attempt. If you stop or reload a save at the post, read the sign again.

## Reading the river

| At the fork | When the bands disappear |
| --- | --- |
| ![Fork and western cache](fork.jpg) | ![The same ford in a thunderstorm](flood.jpg) |
| **Upstream** | **On the east bank** |
| ![Bridge above the mist](bridge.jpg) | ![Shelter in autumn at sunset](shelter.jpg) |

Walk straight to the gravel shallows for the short crossing. Deeper water slows your wade and wets your clothing. You can drink or fill the canteen from either end of the ford. If water covers the red marks, follow the higher path north along the bank. The bridge stays above the flood. If the water rises during a wade, turn back toward the nearer bank.

For a stop before the ford, try the open ground beside the western trail between the arrival sign and the fork. Carry the canvas and roll from the cabin and choose **Satchel → Make camp**. Four broken spruces in High Water now yield timber. Cut the logs into billets with a hatchet or set one down for later.

The east trail runs between the bridge and the canoe. Follow the ochre markers toward the bridge to find the shelter. Gather sticks near camp, light the fire and add a billet before boiling your water. The lean-to keeps rain off the bedroll and cuts the wind. The open front still lets the cold in. The sheltered fire burns more slowly in a storm than the exposed one at home.

| Winter dusk | Beneath the roof |
| --- | --- |
| ![Firelight on fresh snow](winter.jpg) | ![The traveller sleeping on the bedroll](bedroll.jpg) |
| **Choosing a night’s rest** | **Spring thaw** |
| ![Fuel and temperature at bedtime](rest.jpg) | ![The canoe in spring](thaw.jpg) |

## Downstream

Find the upturned canoe below the ford. Its cache holds hardtack, dried meat, wood, tinder and sticks. Take what you can carry. Return later for the rest. The canoe marks a landing and stays ashore. There is no boating or trading.

| The landing | A finite supply |
| --- | --- |
| ![The canoe and freight](landing.jpg) | ![The second cache, open](cache.jpg) |

[Fish for trout](../fishing) beyond the canoe, upstream of the western gauge or below the upper bridge. Carry a knife and put a little wood aside for smoking.

Cross back to the fork, then follow the western trail past the cache. Read the cabin sign to return. You arrive east of the original bridge.

![Return to the cabin](return.jpg)

## Reproducing the conditions

**Menu → Developer → Survival simulation** offers **Home trail sign**, **Fork**, **Ford**, **Bridge**, **Shelter** and **Landing**. These controls affect your current journey and autosave. For an isolated test, run the automated checks below.

- Choose **Ford** and move **River level** from 12% to 90%. Compare the gravel, current and red bands. At 62% the crossing closes. Try to walk across, then walk the bridge.
- To watch the rise over time, choose the summer storm preset and set a running day length. Presets hold the clock initially. Sustained heavy rain can close the ford in about an hour of game time. It takes longer to drain. Thaw contributes runoff too.
- At **Shelter** set the fire selector to **Shelter**, choose **Full** and press **Set**. Walk under the roof, choose the bedroll and sleep. The roof cuts away at the entrance. The exposure check can wake you in danger.
- Leave gear at either cache and select **Save game**. Refresh, choose **Continue**, and retrieve the same gear. The chest, trail caches and [field camps](../camping) keep their contents separately. Versions 1–3 migrate on Continue. The browser keeps a local copy under `boreal.survival.v1`, `boreal.survival.v2` or `boreal.survival.v3`. Clearing site data removes local saves and backups.

## Verification

Build with `npm run build` and serve with `npm run preview`. From the repository root in a second terminal run the following.

| Command | Coverage |
| --- | --- |
| `node tests/identity.mjs` and `node tests/save.mjs` | Original harvest IDs, partial trees, logs, version 1 migration, invalid ownership and backups |
| `node tests/catchment.mjs` | Local and distant storms, thaw, retreat of high water, unattended fires, exposure, time slicing, travel forecasts, pack weight and consequences |
| `node tests/crossing-walk.mjs` | Keyboard steering from home, both trails, blocked ford, hatchet transfer, two reloads and the return to the cabin |
| `node tests/crossing-camp.mjs` | Travel warnings, safe defaults, risky returns, cancellation, injury, death, harvesting, rising water mid-wade, boiling and overnight shelter |
| `node tests/crossing-gallery.mjs` | Rendered shots, mobile sign and cache interaction, repeated scene changes. Set `OUT` for a temporary directory. |

The gallery uses Chromium touch emulation at 844 × 390, ordinary gameplay zoom and the real HUD. The trail departure uses the starting weather. Later scenes use controlled positions, weather and river levels to illustrate different states.

### Rendering cost

Linux cloud worker, headless Chromium 156.0.8078.79, ANGLE SwiftShader, Balanced, emulated landscape 844 × 390 at DPR 1 with a 759 × 351 drawing buffer. The short cabin check used clear weather at 09:00, day 252. `CABIN=1 WARMUP=2 FRAMES=6 node tests/survival-bench.mjs` measures a step, draw and blocking pixel readback. The two builds ended at identical coordinates.

| Build or view | Main-pass draws | Triangles | Median wall time |
| --- | ---: | ---: | ---: |
| Cabin at ee6a93e | 117 | 247,672 | 2,347 ms |
| Cabin with High Water | 117 | 249,106 | 2,197 ms |
| Ford, clear | 108 | 218,783 | Single capture |
| Ford, flooded | 109 | 230,127 | Single capture |
| Shelter, snow and firelight | 115 | 243,172 | Single capture |

The timings describe a short software-rendered sample. They cannot establish a speed improvement or predict phone frame rates. The region is built on first entry and kept in memory for return trips. First-entry latency, peak memory and sustained performance still need physical-device profiling.
