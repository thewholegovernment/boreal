# Following a whitetail

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Campfires](../camping) · [Smoking meat and fish](../fishing) · [High Water](../crossing)

![Sighting a buck across the south meadow](aim.jpg)

## From the cabin

**Open the chest, select Flintlock long gun and choose Take kit.** The woodsman starts with his knife. Leave 3.8 kg free for venison and a hide. Older journeys receive the gun and twelve shots in the cabin chest on Continue. Keep your current save.

![The gun and powder in the cabin chest](kit.jpg)

Step outside. Open the satchel, select the gun and choose **Reload**. Let the woodsman finish. You can put a loaded gun away and retrieve it later. Equipping it makes him carry it in his hands during an ordinary walk.

![Reloading outside the cabin](reload.jpg)

From the cabin clearing take the broad path **down and slightly left**. Keep the outdoor fire and the bench on your right. Look for the berry bushes and a slender fir where the path narrows. Just past the mushrooms, choose **Read tracks**. The woodsman crouches to examine the prints. Read the short-lived **Trail direction** arrow on the left. Round the fir, then look **left and slightly up** into the meadow. The buck feeds here on a new morning. It can move on, especially if you run.

![Reading fresh tracks by the fir](reading.jpg)

## Keeping the wind in your favour

- Tap **Hunt** or press **Q** to stalk. Reading a print puts you in this stance automatically. Choose **Walk** or press **Q** again to move at your usual pace.
- A print tells you which way the animal went when it left that mark. Fresh, recent and faint describe its condition. Widely spaced impressions indicate flight. Rain and fresh snow erase the trail quickly.
- After a few paces the arrow returns to **Wind**. It points where your scent travels. If it points toward the animal, move in a wide arc. Running, hard work, approaching head-on or getting too close can send game bounding away. Stop and watch the head and ears.
- With a clear view, open the action menu. Choose **Observe** to check the animal without firing. You can also watch wildlife and read sign without taking the gun.
- Choose **Take aim**. The view eases toward the space between you and the animal. Let the gun settle. When **Steady** turns amber, tap **Fire** or press **E** once. Tapping early wastes a shot. Wait for the next breath if you miss the moment. Use **Lower** or **Q** to let it pass. A blocked line or an animal that bolts can spoil the opportunity.

![A single flash in the clearing](shot.jpg)

## Bringing food home

Walk to the fallen animal and choose **Field dress**. Finish within 18 game hours. The weather, campfires and your condition continue to change as you work. If interrupted, you can try again while the meat is still good.

| Game | Time | Space in pack | Yield | At the fire |
| --- | --- | --- | --- | --- |
| White-tailed deer | 38 min | 3.80 kg | Five venison portions and a hide | Roast a portion, or smoke strips outdoors |
| Snowshoe hare | 12 min | 0.54 kg | One hare portion and a pelt | Roast for 15 min |

![Working with a knife in the meadow](dress.jpg)

The report can startle other animals in the area. Try another part of the woods the next day. A hare range needs at least two days to repopulate and a deer range four. Leave the area to give game a chance to return. The animals follow local feeding paths and can run off them. Both the cabin woods and High Water hold game.

In winter a snowshoe hare can be harder to spot than its trail. Look below the falls on the cabin side of the river. Follow the paired prints to the dark ear tips.

![A snowshoe hare in its winter coat below the falls](hare-aim.jpg)

Store hides and pelts in the chest or a field cache. Use the [frame beside the cabin](../trapping) to soften and smoke them, then sew a warm lining. A snare and the long gun draw from the same hare population. The twelve shots are finite. In mild weather fresh venison keeps for about 36 hours in a satchel and hare meat for 24. [Smoke the meat](../provisions) on the outdoor rack for a longer trip.

![Venison and a deer hide in the satchel](hide.jpg)

## Inspection

**Pause → Developer → Survival simulation** includes a Track destination for each range. Travel goes to the usual trail. The animal may be elsewhere. **Restore resources & return traps** resets wildlife along with timber, forage and trout. Add **Powder & ball** for extended testing. Developer changes affect the current save.

The images above are gameplay captures in Chromium 156 on Linux, ANGLE SwiftShader, Balanced at 844 × 390 and DPR 1. Some captures use the in-game zoom. The two seasons were staged separately. At this size the meadow sight picture above took 92 renderer calls and the firing frame 126, including the muzzle and smoke effects. These counts measure scene complexity. Physical phone performance remains unmeasured.

With a production preview running, run the following from the repository root.

- `node tests/wildlife.mjs` checks route traversal, wind, weather, return after alarm, cover, shot timing and recovery across both species.
- `node tests/hunt-motion.mjs` checks grip, sight line, flash, ground and knife contact through 7,431 frames on three grades.
- `node tests/hunting.mjs` uses Chromium touch and keyboard input. It covers the kit, stalking on the south path, lowering, firing, saves, field dressing and cooking a hare. The hare case resets the animals after the meadow shot alarms them.
- `node tests/save.mjs` and `node tests/pack.mjs` cover old journeys, gun ownership, charge weight, caches and transfers.
