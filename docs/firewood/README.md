# A winter wood run

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Putting food by](../provisions) · [Field camps](../camping) · [High Water](../crossing)

A split log gives you seven billets, a stick of kindling and a curl of tinder. With a cold hearth, four billets over fresh kindling burn a little over eight hours. If you also need to dry out during the day, cook or run a smoking rack, plan another outing soon.

![The wood reserve beside the food estimate in the winter journal](winter-stores.jpg)

Open the chest or larder and choose **Winter stores**. The firewood entry combines the chest and the outdoor pile by the cabin. Tap it to open the chest at the firewood entry. The estimate assumes you have kindling and tinder. It excludes carried wood, field caches, unsplit logs and fuel already burning.

## Beyond the bend

1. Leave the gun and camp kit behind if you need room. Bring your **hatchet** and leave **9 kg** free for a full set of billets.
2. From the cabin door take the westward path, away from the bridge. Follow the bend into the pines. Keep going west for roughly another 13 metres. Look for a snapped spruce lying low among the ferns, with a pale, splintered end. Five such lengths lie in the cabin woods on a new journey. Another lies east of the lean-to at High Water.
3. Choose **Trim spruce**. Each fall yields one log on the ground. You can leave the trimmed log there until you have room.
4. Choose **Cut firewood here** to work with your hatchet. Alternatively, **Lift log**, shoulder it home, set it on the block and split it with your axe. Stopping before the last stroke leaves the wood where it was.

![The western clearing at ordinary walking zoom](west.jpg)

| The hatchet stroke | A trimmed length left for later |
| --- | --- |
| ![Trimming the dead spruce](trim.jpg) | ![Ready to lift or cut on site](log.jpg) |

## After a storm

Cold, heavy snow and high wind bring down more deadwood across the two regions. A storm can leave the stretch you know untouched. Try a different stand on your next trip. Felled trees leave permanent stumps. The open ground near the cabin can eventually catch small branches in a gale. To get full logs you'll need to go farther afield.

| On the lookout ridge | Ready for the walk home |
| --- | --- |
| ![Snow on the ridge above the cabin](ridge.jpg) | ![Carrying a single log](carry.jpg) |

![A length of fallen spruce east of the High Water shelter](high-water.jpg)

**Continue** keeps your stumps, unclaimed logs, traps, stores and food ages. Previously gathered branches begin their recovery period on upgrade. For inspection, **Developer → Survival simulation → Windfall · Home** or **Windfall · High Water** visits an existing fall. These tools affect the current journey.

## Balance and verification

- Each basin accumulates weather exposure on the survival clock, including travel, sleep and time spent elsewhere. Opening the game again or changing the calendar in Developer adds no elapsed hours.
- There are 71 possible locations in the cabin woods, all at least 35 metres from the door, and six in High Water. At most 12 and two untrimmed falls respectively can lie waiting. Surplus weather events are lost. Cut logs stay put. After the log leaves, the same gap must wait 52–86 game days before it can receive another.
- A harvested branch site within 16 metres of home needs at least 45 days and strong wind to become eligible. Each brush pickup supplies three sticks and tinder. Standing deadwood remains a finite reserve of two logs per tree.
- In a year of automatic weather, collecting every new home-region fall at once yielded **187 logs** beyond the initial five. Of those, 40 were within 50 metres. The 90 winter days yielded **70 logs**, or **490 billets**. This is an upper bound on that route through the calendar. The trial suspends personal depletion and assumes perfect collection.
- Two separate winter heating trials used **537** and **633** billets over 90 days with the ordinary wool coat. They supply food, water and fuel to measure demand. Both allow up to six outdoor walking hours per day, return indoors when cold, and sleep eight hours. One feeds the hearth below 45 warmth and adds three billets before bed. The warmer routine uses 55 and four. Cooking and campfires cost extra.

Run `node tests/woodland.mjs` for these measurements, the clock checks and the depletion limits. `node tests/save.mjs` covers old saves and invalid harvest states. With `npm run preview` running after a build, use `OUT=/tmp/boreal-wood node tests/windfalls.mjs` to reproduce the gallery. This Chromium test walks west using the movement keys and operates touch controls. It moves directly between later work sites, sets winter conditions for the ridge, and advances a separate day of severe weather in High Water to check that the home region continues changing.
