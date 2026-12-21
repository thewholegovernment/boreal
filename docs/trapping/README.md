# A morning on the trapline

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Hunting](../hunting) · [Life at the cabin](../survival) · [High Water](../crossing)

**Continue your journey.** Older saves receive the kit in the cabin chest on their first load. Hides and pelts you put away earlier are ready to work. You can take a hare without using one of the twelve charges for the long gun.

## From the door to the first run

1. At the chest, select **Materials → Cord snare → Take kit**. Two snares and one wooden box weigh 1.94 kg together. For a light pack, **Take one** gives you a single snare.
2. Walk toward the bridge. Before crossing, turn upstream and follow the water toward the falls. **Keep the river on your right.** Look for the low stump between the berry bush and the grey rocks. On bare ground the paired prints can be faint.
3. At **Hare run · Falls bank**, tap the prompt or press **E**. Choose **Set snare**. The woodsman kneels to set the cord. A short red tie marks the gear.
4. Go about your day elsewhere. Check back that evening or the following morning. Bring your knife and leave **0.54 kg** free for the meat and pelt.

![A cord snare selected in the cabin chest](trap-kit.jpg)

![The first run in the ordinary walking view, with the cabin roof to the left and the waterfall to the right](falls-bank.jpg)

![Kneeling beside the paired prints to set the cord](set-snare.jpg)

## A daily round

Open **Satchel → Trapline** to recall each landmark and how long ago you visited. A set can change while you are gone. You have to go back to find out what happened.

![The field journal after placing a snare below the falls](trapline.jpg)

Each run takes one trap. Snares are light and quick to set. The box usually takes longer to catch a hare unless you **Bait with berries**. An unbaited trap can spring empty. Leave the area quiet for several game hours. Dawn and dusk are good times for hares to move. Wind and precipitation slow them down. Sleep, travel and time spent working all count.

| Region | Run | Where to look |
| --- | --- | --- |
| Cabin woods | Falls bank | Beside the stump below the falls |
| Cabin woods | Lookout ridge | By the lone fir on the rim east of the lookout |
| Cabin woods | Birch hollow | Among white trunks on the brook’s north bank |
| Cabin woods | Fen edge | In the spruce gap north of the fen stream |
| High Water | Bridge trail | On the uphill bend of the high path from the fork |
| High Water | Granite ledge | West along the ledge from the last bend of the bridge trail |

![Setting the wooden box on the lookout ridge](set-box.jpg)

**Dress hare** takes twelve game minutes. Finish within **24 game hours of the catch**. A spoiled catch yields nothing. Reset the trap or pack it up and try another site. Roast the meat today or [smoke it for winter](../provisions). A box trap takes fresh berries first, then dried berries if you have no fresh ones. Both trapping and shooting draw from the same population. Allow at least two days for another hare on a harvested run.

![Returning to the snare with a catch](snared.jpg)

## A lining for winter

Stand at the **hide frame just left of the cabin steps** with a hunting knife and one skin. Choose **Work hides**. The frame takes one skin at a time.

| Skin | Scrape and stretch | Typical drying time in fair weather | Finish with one firewood |
| --- | --- | --- | --- |
| Hare pelt from a trap or a hunt | 14 min | About 8 h | Smoke fur for 23 min to make dressed fur |
| Deer hide from a hunt | 24 min | About 16 h | Smoke buckskin for 38 min |

![The fresh deer hide beside the cabin](hide-frame.jpg)

The skin dries while you sleep, hunt or travel. Rain can halt drying and freezing weather slows it down. **Satchel → Trapline** shows the progress of the skin and the materials in your pack. Once dry, bring a piece of firewood to the frame to soften and smoke the skin.

![The journal shows the drying hide and the dressed fur in the satchel](drying.jpg)

![Softening and smoking buckskin at the frame](finish-hide.jpg)

Bring **one buckskin and one dressed fur** to the frame. **Sew fur lining** takes 48 game minutes. Select **Satchel → Clothing → Fur lining → Equip**. It weighs 0.84 kg. With the wool coat, insulation rises from **65% to 86%**. You can see a pale fur edge at the neck. Wind and wet clothing still matter.

![The equipped lining and insulation in the satchel](lining.jpg)

## Scope and verification

The six runs follow existing snowshoe hare trails. A catch is resolved on the survival clock while the run is unattended. The animation shows retrieval and handling, with dressing included in the elapsed work. Hide work condenses several traditional stages into three visits to a single frame. Only the lining uses these materials so far.

- `node tests/trapline.mjs` checks the six ranges, quiet time, shooting and trapping the same population, repeat rewards, spoilage, recovery, drying in different weather, insulation and catch timing at 15, 30, 60 and 120 updates per second.
- `node tests/save.mjs` checks migrations from versions 1 through 5, the original backup, conservation across camps and set traps, and resuming with a skin on the frame.
- Run `npm run build` and `npm run preview`, then `OUT=/tmp/boreal-line node tests/trapping.mjs` in a second terminal to reproduce the gallery. The test walks to the first run and the frame with movement keys, uses the touch interface, interrupts work, reloads saves and tests both traps and both skins. It skips longer walks, advances the clock indoors with survival depletion suspended, and supplies one berry portion and one deer hide. The separate hunting test obtains a hide in the field.
- Images were captured in Chromium with software WebGL and an emulated 844 × 390 touch viewport. The falls approach uses walking zoom. Close views use the game's zoom control. These checks do not measure handset performance.
