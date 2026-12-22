# The terrain survey

[Start on The Stair](https://thewholegovernment.github.io/boreal/?survey) · [Start the full crossing at Western Spruce](https://thewholegovernment.github.io/boreal/?survey&station=Western%20Spruce) · [Return to Boreal](https://thewholegovernment.github.io/boreal/)

This is a walk through a separate 2 by 2.4 kilometre valley. It tests the scale of a day's travel, how clearly you can see a change of grade and how the landscape holds together when you double back. High Water, your stores and your survival save stay where you left them. The survey has weather, movement and sound. There are no provisions, camps or survival penalties here.

![The Stair, a narrow ascending path cut through a wall of rock](start.jpg)

[Compare the bank at Granite Woods and the drop at Upper Ledge in portrait orientation.](relief)

## Try three walks

1. **Read the slope.** From The Stair, tap **Follow trail**. Watch how the trees drop below you and how the walk slows as the trail pitches up. Open **☰ → Traverse → Walk west** to retrace your steps. Keep going downhill to wade through Gravel Ford.
2. **Leave a trace.** On clear, dry ground choose **Raise cairn** in Traverse. Go to Otter Lake using **Start at → Go to landmark**. Then choose **Visit last cairn**. Return after a reload to find the same stone marker. Stand next to it to remove it.
3. **Spend a day on foot.** Open the Western Spruce link above. The two endpoint links start at 8:15 am. Follow the trail east past the burn, over Poplar Hills and down to the water. The hardest climb starts across the river. Pass the rim of Windward Heights to reach [East Hollow](https://thewholegovernment.github.io/boreal/?survey&station=East%20Hollow). You can walk back the same way.

| The trail in profile | Climbing away from a cairn |
| --- | --- |
| ![The white bead shows the current position on the west to east elevation profile](guide.jpg) | ![A flag on a stack of stones by the path](climb.jpg) |

## Controls

Open from a journey through **Pause → Developer → Terrain survey ↗**, or use a direct link. The survey opens separately. The upper left shows height above river level and the direction of a sustained change of slope. The white line in Traverse indicates how far east you are. The bead disappears off the path because the profile shows the trail's elevation.

| Action | Touch | Keyboard and mouse |
| --- | --- | --- |
| Move or take over from automatic walking | Drag the stick | WASD or arrows |
| Run while steering | Toggle the runner | Hold Shift |
| Follow the trail or stop | Follow trail / Stop | T |
| Choose a direction or jump to a landmark | ☰ → Traverse | Esc → Traverse |
| Raise or remove a cairn | Traverse | E |
| Zoom | Pinch | Scroll, R to reset |

The trail controls appear near the tread. You can roam in any direction where the slope, water depth and rocks allow. A river crossing needs shallow water even in winter. Traverse pauses your walk. Use the **Developer** tab for time, weather, quality and **Performance**. A weather preset holds the clock until you choose another day length. Only the cairns persist in this valley, up to 32 in this browser. Reloading restarts at the linked landmark.

## Views along the way

| [Western Spruce](https://thewholegovernment.github.io/boreal/?survey&station=Western%20Spruce) in mist | [Cinder Wood](https://thewholegovernment.github.io/boreal/?survey&station=Cinder%20Wood) at sunset |
| --- | --- |
| ![Evergreens receding into fog beside the path](spruce.jpg) | ![Standing dead trees and fallen trunks on a burn](burn.jpg) |
| **Poplar Hills** | **Gravel Ford** |
| ![A break in the mixed forest at a crest](hill.jpg) | ![The trail runs down to a shallow gravel bar](ford.jpg) |
| **Upper Ledge** | **Windward Heights** |
| ![Rock pillars above a trail with an exposed lower edge](shelf.jpg) | ![The ridge above a wooded depression](wind.jpg) |

### Beyond the trail

| [Otter Lake](https://thewholegovernment.github.io/boreal/?survey&station=Otter%20Lake) | [Sedge Flats](https://thewholegovernment.github.io/boreal/?survey&station=Sedge%20Flats) |
| --- | --- |
| ![A high overlook above Otter Lake](lake.jpg) | ![Rushes at the waterline](marsh.jpg) |
| **North Divide in the thaw** | **Back at the cairn** |
| ![Thin trees on high ground under spring snow](divide.jpg) | ![The same cairn on terrain regenerated after a trip to the lake](cairn.jpg) |

### The same ascent in winter

| The Stair at dusk | Upper Ledge in a blizzard |
| --- | --- |
| ![Snow coats the shelf but leaves the steep rock face exposed](snow.jpg) | ![The pale tread between two dark rock faces](storm.jpg) |

## Field measurements

The centre of the path was sampled every 10 cm between the two trailheads. The 19,961 samples were traversable, with about 175 m of cumulative ascent eastbound. The trail peaks about 94 m above the water. An automated crossing with the player controller walked 2.18 km in 16 minutes 52 seconds of simulated movement. That advances the default clock by about 7 hours 35 minutes. Detours, stops, weather and pack planning are reasons to test an overnight expedition next.

These pictures and the crossing used Chromium on Linux with SwiftShader, an emulated 844 × 390 touch viewport and Balanced quality. The crossing uses 50 ms simulation steps, waits for tile loads and draws periodic samples. Its time measures travel balance. It cannot predict frame rate or loading time on a phone. A separate 1240 × 700 High quality desktop simulation reversed over the ford approach with asynchronous tile loading and periodic draws. There were no waits at the safety boundary in that run. The resident tile count never exceeded 36. Physical mobile performance still needs testing.

## Reproduce

Run a production preview with `npm run build` and `npm run preview -- --port 4188`. From the checkout in another terminal run the commands below. Set `CHROME` for a browser outside `/usr/bin/chromium` or `URL` for a different root ending in a slash.

```sh
node tests/survey-land.mjs
node tests/survey.mjs
RELIEF=1 OUT=/tmp/relief node tests/survey.mjs
CROSS=1 GALLERY=1 OUT=/tmp/survey-gallery node tests/survey.mjs
DESKTOP=1 W=1240 H=700 STREAM=1 OUT=/tmp/survey-desktop node tests/survey.mjs
```

The first test checks seams, reconstruction, release, stale results and passability. The browser test checks input, ascent, a marker round trip and survival save isolation. The optional runs exercise the whole trail and rapid changes of direction. See [the streaming design](../../ARCHITECTURE.md#streaming-terrain-survey) for how the valley is built.
