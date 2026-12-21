# A line in the water

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [High Water](../crossing) · [Making camp](../camping) · [Survival guide](../survival)

![The cork at the pool below the falls](bank-pool.jpg)

## Your first trout

1. At the cabin chest, take the **Willow fishing rod**. The rod includes a line and hook. Leave room for 0.7 kg of fish. The hunting knife in the starting pack will come in handy later.
2. Follow the path east from the cabin. At the first end of the wooden bridge, stay on the cabin side and turn upstream toward the falls. Look for small rings beside the bank, just above the railing.
3. Choose **Fish → Cast a line**. On a keyboard, press **E** then **1**. If another object is selected, use **Also nearby** to cycle through it. The woodsman walks to the edge and casts. Equipping the rod in advance lets you see it while walking.
4. Watch the float. When it dips and the amber prompt appears, tap **Set hook** or press **E** once. Let him bring the trout in. The hands take the line, then steady the catch. Stopping before he secures the fish releases it.
5. Select **Brook trout → Clean trout** in the satchel. Leave enough dry ground for the board. The woodsman turns or steps inland before kneeling. Light a fire, add fuel and decide how much to put aside for tomorrow.

| At the cabin chest | The bank near the bridge |
| --- | --- |
| ![Taking the willow rod](rod.jpg) | ![The bridge approach](near.jpg) |
| ![The float dips](hook.jpg) | ![Landing the fish](caught.jpg) |

![Setting out the cleaning board inland of the bridge](board.jpg)

## Where to cast

| Region | Bank | How to find it |
| --- | --- | --- |
| Home | Cabin bridge | Upstream of the first railing on the cabin side |
| Home | Falls pool | Follow the same shore up to the waterfall |
| Home | Northern mere | Western shore of the lake in the far north |
| High Water | West fork | Walk upstream from the near red gauge at the ford |
| High Water | Upper bridge | On the western bank, just downstream of the timber bridge |
| High Water | Canoe landing | Across the ford, beyond the bow of the canoe |

| The western fork | The landing across the river |
| --- | --- |
| ![Waiting just above the ford gauge](bank-fork.jpg) | ![The line above the canoe](bank-landing.jpg) |

The first cast in fair conditions at an untouched bank gets a bite. Dawn, dusk and light cloud make good fishing. Strong wind, darkness, cold and a high river make a quiet drift more likely. A drift takes 9–37 game minutes. Check the light before starting another. A bite gives you 3.6 seconds of play to respond, independent of the day length. Pausing the game stops the clock.

Each home pool supports three catches, each High Water pool four. They recover one fish at a time. In mild weather the first fish returns after 20 game hours at home and 16 upriver. Each additional fish missing when you land a catch adds five hours to its return. Winter can add another 16 hours. Ice can close a bank entirely. **Restore all harvested resources** resets the pools in the developer panel.

![Bringing in a trout at the northern mere](land-mere.jpg)

## The fire and the larder

| Food | Work | Keeps for | Weight | Effect when eaten |
| --- | --- | --- | --- | --- |
| Brook trout | Land the fish | 12 hours | 0.70 kg | Clean first |
| Cleaned trout | 5 minutes with a knife | 24 hours | 0.48 kg | Cook first |
| Roast trout | 12 minutes at a steady fire | 36 hours | 0.39 kg | Relieves 42 hunger and 6 thirst |
| Smoked trout | 90 minutes outdoors for up to three | 12 days | 0.23 kg | Relieves 34 hunger and adds 4 thirst |

| The catch | Ready for the fire |
| --- | --- |
| ![Brook trout in the satchel](trout.jpg) | ![Cleaned trout](dressed.jpg) |
| ![Roasting and smoking choices](fire.jpg) | ![Smoked trout and its remaining life](smoked.jpg) |

Roast over the cabin hearth or any outdoor fire. Outdoors, **Smoke trout** puts up to three cleaned trout on a temporary rack together. Bring at least one billet to feed the kindling and extra wood in bad weather. Smoking requires at least 105 minutes of fuel to start. A failing flame or dangerous exposure can interrupt it. The clock and the fire keep running during work. The catch stays in the satchel until the batch finishes, subject to spoilage. You can also smoke up to three portions of raw venison with a knife to make the existing dried provision.

![Wood smoke and firelight near the cabin at dusk](smoke.jpg)

![Smoking two trout at a High Water field camp](camp-smoke.jpg)

The journal shows when the oldest portion will spoil. Eat, prepare or transfer that one first. Every fish keeps its own age in the pack, cabin, trail caches and camps. Travel and sleep count. Closing the game pauses this world. The table gives ordinary storage times for fresh portions at mild temperatures. Cold and the [cabin larder](../provisions) slow spoilage. Cleaning a fish retains its remaining fraction of freshness.

**Continue** upgrades older local saves and puts one rod in the cabin chest. Your existing pack, camps and harvested resources carry over. The original is backed up in this browser before the upgrade.

## Verification

Use **Menu → Developer → Survival simulation** to visit any of the six **Fish** destinations. **Add one** retrieves the existing rod from storage or gives a fresh portion of the chosen fish. These controls affect the active journey.

Run the following from the project root, with the production preview running on port 4173 for the browser check.

| Command | Coverage |
| --- | --- |
| `node tests/fishery.mjs` | Weather, ice, pressure, time, danger, meals and preservation, including drift timing at 15, 30, 60 and 120 steps per second |
| `node tests/angling.mjs` | Live grips, willow joints, cord, cork, trout, spit, interruption and animation events at two water heights |
| `node tests/fishing.mjs` | Chromium bridge approach, keyboard and touch, missed and cancelled takes, landing, depletion, restoring, cleaning, fire tending, interrupted smoking, roasting, curing and spoilage |
| `node tests/pack.mjs` and `node tests/save.mjs` | Stack ages, transfers, old saves, backups, cache expiry, damaged journals and ownership |

A separate playthrough landed one trout at the cabin bridge and another above the ford, pitched a shelter in High Water and smoked both portions together. After a reload and a return journey, both portions kept their original deadlines in the cabin chest. The check used test positioning between distant sites and the actual **Return to cabin woods** action.

Images use the live game renderer in headless Chromium with ANGLE SwiftShader, Balanced quality, 844 × 390 CSS pixels and touch emulation. Some views use the normal zoom controls for closer inspection. The tests position the traveller near sites and step the simulation. They do not measure frame rate on a phone.
