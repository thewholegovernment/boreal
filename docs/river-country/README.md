# High Water • The river country

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Getting to the ford](../crossing) · [Packing a camp](../camping) · [Fishing](../fishing)

Cross the little bridge east of home and read the ochre trail sign. **Walk to High Water** takes an hour and three quarters with a light pack. You can continue an existing journey. Pack a drink, something to eat and fuel for the return. The only permanent bedroll beyond the cabin is under the lean-to near the timber bridge.

Open **Menu → River sketch** or press **M**. Use the page arrows for five closer views. The compass rose aligns with the game camera. The ink shows the trails and the state of the fords. Find your own position by matching the bends and landmarks.

![The overview and five detail pages are available even before departure](sketch.jpg)

## An overnight trip to the wintering post

From the trail sign on arrival, follow the worn path to the fork cache. Wade the ford while the red marks are visible. If the river is up, take the high path to the timber bridge, cross and follow the bank downstream past the lean-to. On the east side of the ford, watch for the path dividing under an ochre mark.

| Over Three Sisters | Through Birch Vale |
| --- | --- |
| ![Granite spires above the exposed trail](ridge.jpg) | ![The sheltered path through the birches at sundown](vale.jpg) |
| Take the upper path. Three great teeth of granite mark the short, windy climb. | The lower route winds through deciduous woods. The air is calmer here. Look for hare tracks at the turn. |

The post is deserted. Step under the remaining roof to get out of the rain. Its chest holds five charges of powder and ball, hardtack and tinder. Once you've taken them, the chest is yours to stock. Food keeps ageing while you're away.

![Opening the cache at the post](stores.jpg)

There's no working hearth here. Bring canvas and a bedroll for a night near the post. Try **Satchel → Make camp** on the level shoulder just west of the yard. Leave yourself enough daylight to cut wood.

![Snow at the wintering post](post-snow.jpg)

## Fishing above the bridge

Both banks lead to Long Lake. Take the rod from the cabin chest before you leave. Fish either shore and look for the drying net and creel on the eastern side. A faint path from there climbs to the post.

![Casting from the eastern fishing station by the net](casting.jpg)

| The Narrows during thaw | After heavy rain |
| --- | --- |
| ![Gravel sill at the lake head](narrows.jpg) | ![Flooded Narrows and warning to take the downstream bridge](flood.jpg) |

Check the gauges again before crossing. The Narrows and the central ford close together. If the water rises while you're in it, retreat to the nearer bank. From the Narrows, follow either shore **downstream** to the timber bridge.

## Down through Beaver flats

Follow the river from the canoe landing past the rushes. There are two more fishing banks here. Cross on the split logs and walk back up the west bank past a lodge made of sticks. Gnawed stumps and the lodge are landmarks. The animals you can track here are deer and hares.

| The lower bridge | Floodwater below the deck |
| --- | --- |
| ![The downstream timber crossing](log-bridge.jpg) | ![Log bridge in rain](log-flood.jpg) |

![The west bank at the beaver lodge](lodge.jpg)

## West of the cabin trail

Turn west at the arrival sign to reach White Meadow. The open ground gives a good view of passing deer. Turn north for the Old Burn. Among the black trunks, the chimney and burnt foundation mark the place to look for a hare run and berries. The path continues to the western shore of Long Lake.

| White Meadow | Old Burn |
| --- | --- |
| ![Deer in the clearing](white-meadow.jpg) | ![A collapsed hearth and a burnt sill](ashes.jpg) |

## Field checks

Use **Menu → Developer → Survival simulation** to select a destination and choose **Travel**. This moves your character. Save first if you want to walk the same route again.

- With the built preview running, `node tests/river-walk.mjs` drives ten sections from their junctions using movement keys. It covered 982 m. A half-metre flood fill from the arrival sign reached about 32,600 m² at both low water and flood stage. These are connected ground estimates. The walk also checks access to foraging spots, windfall approaches, fishing banks, trap runs and animal paths, plus retreats after saving midstream.
- Estimated tree crown intersections on the camera ray through the traveller's chest were zero in 1,968 samples along the routes. This checks planting. Branches, rocks and off-trail cutaways still need visual review.
- In `node tests/catchment.mjs`, 90 minutes resting at 2 °C regional temperature with 34% initial wetness left 34.5 warmth on the ridge, 50.6 at the fork and 56.3 in the vale. These are stationary comparisons. Actual walks differ in length and exertion.
- `node tests/river-post.mjs` uses touch input to move supplies, pitch a camp, save, reload and revisit. `node tests/save.mjs` checks migration to v9, including the original food dates and a backup of the previous save. `node tests/survival-touch.mjs` exercises all six sketch pages.
- The expansion adds 21 harvestable dead trees, 60 gathering spots and 20 potential windfall sites. High Water still has at most two untrimmed windfalls at once. The regional renewal clock is unchanged.
- Captures use the normal camera with seasonal presets in Linux Chromium 156, SwiftShader, touch emulation at 844 × 390, DPR 1, Balanced at 0.9 scale. The post cache view reported 94 draws and 141,847 triangles. The snowy post reported 93 and 147,512. These counters measure scene complexity. Frame rates depend on the device. Physical phones were unavailable.

Run `OUT=/tmp/river node tests/river-gallery.mjs` to reproduce the views in a separate directory. Set `ONLY=stores,post-snow` to select individual stops. The sketch is captured last.
