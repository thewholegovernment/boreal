# A night on the trail

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Survival controls](../survival) · [High Water route](../crossing)

![Firelight across the wool bedroll beside the western trail](sleeping.jpg)

## Setting out

At the cabin chest, select **Wool bedroll** or **Canvas fly** and choose **Take both**. The pair weighs 2.85 kg. Pack dry tinder, sticks, firewood, flint and steel, food and a filled canteen. There is one set of bedding in each journey. Continuing an older save puts it in your chest without changing the load you were carrying.

![The satchel with wool bedroll selected](satchel.jpg)

For a first outing, take the eastern trail to High Water. From the arrival sign, walk toward the fork. Stop near the loose sticks before you reach the fork cache. Look for a grassy shelf on the near side of the trail. You can also camp in the home woods.

Open **Satchel → Make camp** or press **B**. The clock stops while you compare sites. Use the two arrows to see other pitches, including how well each one blocks the current wind. The scene shows the actual location, orientation and scale of the gear. Tap the timed action or press **1** to begin. Close the panel or press **Esc** to keep walking. If there is no clear site, try a broad patch of dry grass away from paths, steep banks and other fires.

![Choosing a pitch near the High Water fork](choose.jpg)

| Choice | Gear needed | Setup time | What you gain |
| --- | --- | ---: | --- |
| Fire ring | None | 4 min | A place to light a fire and cache supplies |
| Open bedroll | Wool bedroll | 8 min | A place to sleep and an unlit fire ring |
| Canvas shelter | Bedroll and canvas | 18 min | Dry bedding, protection from rain and some wind, and a ring in front |

At a bare bedroll you can add the fly later. When setting up or taking down camp, stopping partway spends the elapsed time and effort. Gear changes hands only at completion.

![Cycling sites at 568 × 320 in the home woods](next.jpg)

## Keeping warm

Work at the stones to light the fire using flint and steel, tinder and a stick. Add wood before cooking, boiling water or settling in. A handful of sticks will stretch a flame. A billet lasts longer. Wind and precipitation hasten burnout, and a fire you leave behind keeps burning while you travel. The fly protects the bedding. The fire remains outside it.

![Warming hands in the evening](warm.jpg)

Collect loose branches or fell a bare, broken spruce. Cut the trunk into two logs. At a log, **Cut firewood here** uses the hatchet for 14 game minutes and yields seven billets, a stick and tinder. At the cabin the block is quicker. A carried log can be set down outdoors. Choose wood or sticks in the satchel to drop one or a stack. The same load will be there on your return.

Use **Also nearby** to switch between the bed and the fire. The bed gives access to sleep, rest, the camp cache and packing. After a night in wet weather, check warmth and wetness before setting out. A fire helps dry soaked clothes. A canvas fly alone cannot keep you warm through every storm.

| Autumn rain | Winter storm |
| --- | --- |
| ![Rain on the same campsite](rain.jpg) | ![Snow at the western pitch](snow.jpg) |

## Preserving a catch

Use a field fire to smoke up to three cleaned trout at once. Add fuel first. A wet, windy night can put the fire out before the 90 minutes are up. [The fishing guide](../fishing) lists the banks and how long each portion keeps. Fish in the camp cache age while you are away.

## Leaving camp

You can walk away and come back later. Leave supplies in the camp cache for your next visit. To carry the bedding away while leaving a stocked cache or burning ring, choose **Take bedding · Leave ring**. Access the remaining cache at the stones. To clear the entire site, empty the cache and extinguish the fire and embers first. Keep space in your pack for the gear.

The journal saves sites, fire states, stores and dropped loads across both regions. A journey allows up to 12 sites and 48 dropped loads. There are no permanent camp markers. In **Developer → Survival simulation**, use **My bedroll** to inspect a deployed kit, **Fen clearing** for open ground or **Nearby fire ring** to check a flame. These controls change your live journey.

## Sightlines

The front of the shelter stays open and opaque. The game favours clear views of both the bed and the stones. Some slopes, closely packed trees and narrow river margins have room only for a fire or no suitable site at all. A blanket follows gentle slopes. Small tufts of grass may still show through at the edges.

| Earlier foreground treatment | Smaller cutaway at the same point |
| --- | --- |
| ![Earlier view by the east sign](before-28.png) | ![Revised view by the east sign](final-28.png) |

The [comparison data](cutaways.csv) isolate the tree and solid-object shader changes against the earlier High Water layout. Each pass walked 83.25 m from the trailhead past the fork, upstream bridge and shelter to the landing, over the same 1,190 steps of 1/30 second. At 32 points spaced along that route, we compared the two versions separately with cutaways disabled. A pixel counted when any RGB channel changed by more than 4 on a scale of 255.

| Affected pixels in the frame | Earlier | Revised |
| --- | ---: | ---: |
| At least one | 32 of 32 | 19 of 32 |
| At least 100 | 29 of 32 | 8 of 32 |
| At least 500 | 23 of 32 | 0 of 32 |
| Total across all samples | 39,420 | 2,433 |

This measures one route in clear weather at noon, before the separate adjustments to tree heights around pitches. Dense off-trail stands can still need a cutaway. Browser conditions were headless Chromium on Linux, ANGLE SwiftShader, touch emulation, Low quality, 740 × 370 CSS pixels and a 481 × 241 drawing buffer. The camping gallery uses Balanced quality at 844 × 390 and 568 × 320. These checks do not establish physical phone performance.

## Verification

Run `npm run build` and `npm run preview` in the project directory. The browser tests use port 4173 by default and a separate save key.

- `node tests/camping.mjs` exercises the touch journal, keyboard shortcut, interrupted work, cooking, water, remote caches, sleep, packing, timber and dropped logs.
- `node tests/camp-weather.mjs` compares wind directions, terrain, bedding, fire and shelter. In the controlled 8 °C downpour the exposed sleeper woke after 342 minutes. With canvas he finished all 480 minutes. The cabin gave him more rest.
- `node tests/save.mjs` and `node tests/pack.mjs` check upgrades, ownership, capacity and atomic transfers.
- `node tests/crossing-walk.mjs` and `node tests/crossing-camp.mjs` check the existing route, caches, dangerous return decision and overnight shelter.
