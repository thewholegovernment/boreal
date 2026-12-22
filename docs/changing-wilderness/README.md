# The Changing Wilderness

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Wildlife guide](../living-wilderness) · [High Water](../high-water) · [Implementation](../../ARCHITECTURE.md#the-changing-wilderness)

Walk out after a downpour. Look for pools in the ruts beside the cabin, watch your boots leave marks, then follow the trail east. The ford may still be closed in sunshine. When the water drops, look just downstream of the west gauge for pale sticks caught in a strip of dark reeds.

![Fresh boot marks across the clearing](prints.jpg)

## A short way to try it

In a game, open **Menu → Developer → Survival simulation**, select a scenario and choose **Apply**. Close the developer tools to walk around.

- **After the gale · +3 h** waits out a storm inside the cabin. Walk out to the bridge and look along the edges of the trail.
- **Receding ford · +10 h** waits for the river to recede and places you at the western gauge. Choose **Driftwood → Actions → Salvage kindling** when available. Try leaving, saving and returning.

These are live survival scenarios. They reset personal conditions and home fires, change the date and weather and advance the current autosave. Food, fires, traps and the river keep running. To protect a favourite journey, try them in a separate browser profile. Turn **Automatic environment** back on under **Calendar & weather** to resume the forecast.

## Field gallery

These are gameplay renders from Chromium. The camera, date and weather were staged for comparison. The clearing uses the game's zoom control at 1.9×. All other frames use ordinary zoom. Open an image to inspect it at full size.

### The cabin and eastern trail

| Before rain | During heavy rain | After the gale |
| --- | --- | --- |
| ![Dry ground](clear.jpg) | ![Rain on the cabin yard](downpour.jpg) | ![Pools on the track](pools.jpg) |

| Before the wind | After the wind |
| --- | --- |
| ![Eastern trail, clear](trail-before.jpg) | ![A downed green spray and loose leaves near the sign](trail-after.jpg) |

The eastern trail comparison holds the ground dry and supplies a single recorded gale to isolate the broken sprays. The wind carries them downwind of local trees. They brown and disappear over four to ten days. Small sprays stay solid and passable. Only established deadwood sites yield logs.

| Portage | Birch Vale | Alderwick |
| --- | --- | --- |
| ![A green bough near the sign](portage.jpg) | ![Deer on a wet track through autumn birch](birch.jpg) | ![Wet ruts in the village](town.jpg) |

### At the ford

| After the flood | After gathering and reloading |
| --- | --- |
| ![Driftwood at low water](ford.jpg) | ![The reed line remains](salvage.jpg) |

A closure lasting at least 30 game minutes followed by a drop below 0.36 leaves a flood line. Six places can catch driftwood, including both portage fords, Beaver Flats, Spar beach, Flags and Sawyers’ pool. High shelves need a larger crest. Each eligible catch holds **one kindling** for five days. No dry tinder comes with it. The reeds weather over nine days. Taking the sticks leaves the bank empty until another qualifying recession at least a week later.

### A second crop

| First picking | A week later |
| --- | --- |
| ![Original patch](first.jpg) | ![No instant regrowth](picked.jpg) |
| **After a soaking rain and a reload** | **After the second picking** |
| ![Smaller crop](flush.jpg) | ![Harvested patch](spent.jpg) |

A harvested patch must have rested for a week when the soil becomes saturated. Fresh chanterelles can appear roughly 8–20 hours later, each patch on its own schedule. The opportunity lasts up to three days in season. One additional portion can be picked per patch per year. A cold soaking or deep snow prevents the bonus. The ordinary first harvest remains available on its existing dates.

### A working clearing

| Fresh cut | Three weeks later | After 110 days |
| --- | --- | --- |
| ![Fresh chips and bright sapwood](cut-0.jpg) | ![Weathered cut](cut-21.jpg) | ![Moss and a young spruce](cut-110.jpg) |

The test advances the age of a cut while holding the sun and summer foliage fixed. The stump stays, even after both logs leave. Moss and the young spruce are scenery. The [winter wood budget](../firewood) and the existing slow windfall schedule are unchanged.

## Verification and limits

- The automatic 365-day sample recorded 20 gales at home, 33 in High Water, 28 warm soakings at home and 54 river recessions. These counts describe one deterministic forecast. The cooldown, crest, local season and previous visits determine the actual harvest.
- The tests compare 15, 30 and 60 updates per second against accelerated time. They exercise unattended runoff, duplicate and interrupted gathering, streamed harvests, a long return, an annual reset and migration from versions 1–10. Existing saves retain all harvests. Undated cuts appear mature.
- Desktop and landscape Chromium completed the cabin walk. Portrait touch at 390 × 844 exercised the ford, salvage and reload. High Water checks crossed Sawyers’ Bridge and walked off trail in rain, fog, darkness and snow.
- Wet boot marks last locally for seconds. The soil and storm history survive reloading. Only the most recent gale in each watershed and the most recent 128 cut dates are stored. The forest and village use local terrain shading for puddles. Water depth, collision and the route network stay on their existing systems.

### Performance sample

Chromium 156 on Linux with ANGLE SwiftShader software rendering, touch emulation at 844 × 390, Balanced, 759 × 351 drawing buffer, device scale 1. Five warm-up frames and 16 measured frames per location, clear weather, walking east. The baseline was `af1bc7d`. Values are medians in milliseconds.

| Location | Submission before → after | Frame with synchronous pixel read before → after | Draws and triangles in both |
| --- | --- | --- | --- |
| Cabin | 8.40 → 8.80 | 1151 → 1139 | 130 and 264,818 |
| Old pines | 4.75 → 5.15 | 1302 → 1392 | 93 and 165,637 |

The software renderer spent most of the test waiting for pixels. This small sample cannot establish physical phone performance. Pools use the ground pass. Broken branches use one local batch. A nearby flood line uses up to two batches. The next useful measurement is a sustained walk on a phone during heavy rain and the following clear morning.

### Reproducing the checks

Run `npm run build` followed by `npm run preview -- --host 127.0.0.1 --port 4193`. In a second terminal run the following commands.

```sh
export URL=http://127.0.0.1:4193/
node tests/changing.mjs
node tests/changing-banks.mjs
node tests/changing-storm.mjs
node tests/changing-cuts.mjs
node tests/save.mjs
node tests/changing-views.mjs
node tests/changing-return.mjs
node tests/high-weather.mjs
FRAMES=16 WARMUP=5 node tests/survival-bench.mjs "${URL}?test&survival"
```

Both gallery scripts write to `/tmp/wilderness` by default. Set `OUT` to change the destination.
