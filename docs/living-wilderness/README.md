# The Living Wilderness

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [High Water field guide](../high-water) · [Architecture](../../ARCHITECTURE.md#the-living-wilderness)

![Two deer at the waterline, a pair of ducks and fresh sign by the east bank](lake.jpg)

Try the east shingle of Long Lake just after sunrise on a calm summer morning. Approach on foot, stop short of the water and watch the far edge of the shallows. Deer lower their heads to drink. A sudden approach can send the ducks up together. Come back at midday or after freeze-up and the bank can be empty.

The easiest short walk starts at home. Look at the birch beside the cabin, listen for the tapping and head toward the bridge. Follow the bank upstream to the plunge pool. Try a slow approach and a run on separate visits. Set **Settings → Sound** to Medium or Full. Headphones help distinguish a sound ahead on the left from a call behind the trees on the right.

## Field gallery

These are Chromium gameplay frames with the usual elevated camera. The viewpoint, date and weather were set for inspection. The crow view uses a staged carcass and the duck flight was triggered with the gun report cue. Open an image to inspect small movements at capture size.

| At home | Across High Water |
| --- | --- |
| [![Bridge and squirrel](bridge.jpg)](bridge.jpg) A red squirrel by the bridge and a woodpecker on the birch. | [![Loons](loons.jpg)](loons.jpg) Long Lake. Watch for the widening rings when a loon dives. |
| [![A pair taking flight](ducks.jpg)](ducks.jpg) A drake and hen lifting off below the falls. | [![Beaver](beaver.jpg)](beaver.jpg) A beaver passes the lodge with a willow cutting. |
| [![Trout](trout.jpg)](trout.jpg) A trout breaks the surface near the bridge. The fishery's own conditions govern activity. | [![Deer](meadow.jpg)](meadow.jpg) A family group in White Meadow. Their tracks, alarms and hunting outcomes persist. |
| [![Red fox](fox.jpg)](fox.jpg) A fox crosses the lookout approach. | [![Resting doe](rest.jpg)](rest.jpg) Two grazing, one bedded at the edge of the trail. |
| [![Crow](crow.jpg)](crow.jpg) A crow comes to undressed quarry. It leaves when disturbed. | [![Autumn](vale.jpg)](vale.jpg) Autumn in Birch Vale. The trees can hide wildlife. |

![A moving shadow under a hawk](hawk.jpg)

Four consecutive crops, 0.55 seconds apart, as a redtail crosses the grass. The shadow follows the slope. Look for butterflies in the same clearing, midges along warm sheltered banks, drops after rain, leaves drifting down and little spills of powder from laden boughs.

| The portage | The landing | A winter return |
| --- | --- | --- |
| [![Portage](portage.jpg)](portage.jpg) | [![Landing](landing.jpg)](landing.jpg) | [![Birches](birch.jpg)](birch.jpg) |

## Sightlines

For the later dense-forest and carcass recovery pass, see [Birch Vale recovery](../playtesting#birch-vale-recovery). The comparisons below document the earlier Living Wilderness release.

**Previous build on the left, Living Wilderness release on the right.** The six rows show the sign, fork cache, dead timber, winter birch and the same stretch of Fir Cathedral at midday and dusk. These are matched crops at normal zoom. Watch the signboard, the continuous trunks and the branches above the player's head.

![Matched before and after crops](sightlines.jpg)

The old shader removed parts of every nearby trunk, including completely bare branches. Small resources shared another cutout. Props such as the sign were classified with buildings, and all stones in a batch could fade together. Bare trunks, winter hardwoods, cuttable deadwood, forage and the small crossing props now stay solid. Each stone carries its own eligibility through batching and streaming. Dense foreground crowns and large obstructions retain a narrow soft opening. Roof removal indoors remains separate. There is no clearing around animals.

A thin branch, trunk or sign can briefly cross the player. That is deliberate. Watch the figure in motion as well as standing still. A stationary character exactly behind a wide bare stem can be partially hidden until the next step.

### Paired render checks

Each measurement renders the same frame twice, moving only the shader's player focus outside the image on the second draw. It counts pixels in a central 192 × 192 sample where the summed absolute RGB difference exceeds 8. The two builds are measured independently. Different animal positions and wind therefore do not get counted as fading. This measures the size of the opening in these particular views. It does not estimate the percentage of a journey spent behind trees.

| Matched view | Pixels affected at 1c69e81 | Living Wilderness |
| --- | ---: | ---: |
| Trail sign | 584 | 0 |
| Fork cache | 454 | 0 |
| Standing snag, near | 1,773 | 0 |
| Standing snag, directly across the body | 1,485 | 0 |
| Bare winter birch | 2,159 | 0 |
| Same birch in leaf | 4,183 | 1,460 |
| Fir stand, edge | 6,316 | 1,402 |
| Fir stand, interior | 5,536 | 1,395 |
| Same firs at dusk | 5,265 | 1,328 |
| Inn interior | 0 | 0 |

## Scope and persistence

Seven new huntable deer runs bring the total to 59 persistent deer and hare ranges. White Meadow and Birch Vale have small groups. Long Lake and Mirror Ponds have drinking runs. Animals follow the solar day, react to weather and share nearby alarms. A bedded animal rises before bolting. Aiming height follows the body. Only the current area runs full escape and collision logic. Distant deer can move along checked paths while terrain is unloaded. The optional bed fraction defaults to standing in earlier saves.

Squirrels, foxes, woodpeckers, crows, water birds and beavers are local encounters. They do not change inventory, harvests or provisions. They can reappear on a later visit and have no persistent individual history. Water animals use 26 selected courses. Fish breaches respect depleted water and yield to a cast. This is a limited habitat model. There is no population economy, predation or simulation of every animal across the basin.

## Verification and cost

Measured on a cloud Linux machine with Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, an emulated touch viewport of 844 × 390, device scale 1 and Balanced quality at 759 × 351. Each production build used the same walk, 5 warmup frames and 16 measured frames per location. Values are medians. The timed frame includes a blocking GPU pixel readback on a software renderer. Treat this as a small comparative sample. Physical phone performance is unverified.

| Location | Draw calls before → after | Triangles before → after | Synchronized frame before → after |
| --- | ---: | ---: | ---: |
| Cabin | 126 → 130 | 261,276 → 264,818 | 964 → 1,012 ms |
| Old pines | 92 → 93 | 165,633 → 165,637 | 1,308 → 1,306 ms |

The 21 mono sounds occupy 2,370,336 bytes of decoded audio, synthesized after unlock. The Web Audio tests cover stereo direction, attenuation, event limits, hush after a gunshot, river banks and habitat differences, touch unlock, pause, mute and the saved volume. They do not measure phone speaker quality.

The field pass included both legacy walks, the annual weather cycle, the White Meadow hunt through save, load, interruption and dressing, a swollen crossing via Sawyers’ Bridge, 134 m of off-trail movement in changing weather, and 101,827 geography samples across runs, banks, routes and other clearances. Review on a physical phone next, especially the duration of two overlapping crowns during a walk, the first sound after unlock and the spacing of encounters on long unscripted journeys.

### Reproducing the checks

Build and serve with `npm run build` and `npm run preview -- --port 4193`. In another terminal use the actual preview URL.

```sh
export URL=http://127.0.0.1:4193/
npm test
MOBILE=1 W=844 H=390 npm test
for suite in living-herds woods-life waterlife living-air living-sound wildlife hunt-motion save high-ecology high-hunt high-weather sound
do
  node tests/$suite.mjs || exit 1
done
MEASURE=check OUT=/tmp/sight node tests/living-sight.mjs
OUT=/tmp/views node tests/living-views.mjs
ONLY=rest OUT=/tmp/views node tests/living-views.mjs
ONLY=redtail OUT=/tmp/views node tests/living-views.mjs
FRAMES=16 WARMUP=5 node tests/survival-bench.mjs "${URL}?test&survival"
```

Use `MEASURE=1` for the previous build to log the old openings without applying the new thresholds.
