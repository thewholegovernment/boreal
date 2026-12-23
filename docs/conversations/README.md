# Word around Alderwick

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Meet the households](../inhabitants) · [High Water atlas](../high-water)

Ask Ruth Moss where she fishes. Then follow the bank upstream past the mill wheel. The spot she describes is a real casting bank, and the answer she gives there in summer may be quite different after a cold spell.

[![Ruth Moss on the wharf in the morning mist](desktop-fishing.jpg)](desktop-fishing.jpg)

## How to talk

Walk up to someone who has stopped. Tap **Greet** or press **E**. The woodsman turns toward them if he’s standing still. Choose **Talk** with the same control. On later visits you can go straight to **Talk**. Near a bench or another usable object, look at the end of **Actions**.

Four questions fit on the page. Choose one and a follow-up takes its place in gold. Ask it, change subjects or leave at any time. On a keyboard use **1–4**, or move with the arrows and press **Enter**. **Farewell**, **Esc** or a tap outside returns to the walk. You stay in place while the village clock and ambient sounds continue.

For a quick visit, use **Menu → Developer → Survival simulation → Alderwick · Workday → Apply**. Select **Alderwick · Supper** instead to start at the inn. Either option relocates the traveller and autosaves. Use a separate browser profile to keep a journey untouched.

## Visits worth making

- **Early morning on the wharf.** Ruth knows Mill bend. She can also point you toward Gideon. Follow her directions when he’s sweeping outside and ask again after he’s gone in to do the accounts.
- **Late morning by the cases in front of the store.** Ask Luc Cole about Portage. A ford can stay high on a clear day. Ask a second question to hear which bridge he’d take.
- **At the inn under the crescent.** Mara Vale knows where to sleep tonight and how to find a roof far beyond Old Burn. Ask her about reaching Portage before dusk, first in the morning, then in the late afternoon.
- **Around seven in the evening.** Look for Hector Bell and Abel Pike together at the counter. Hear both accounts of the short plank. At the table, Joan and Rafe have quite different reasons for keeping a chipped cup.

Who you meet and where depends on the day, the weather and their errands. No conversation is required. Directions leave the map unchanged.

## Gallery

These are gameplay captures. The test harness selects locations, dates, hours and conditions, then uses the same controls as a player. Here the sky over the village stays clear while the ford changes.

| Low water | Flood |
|---|---|
| [![Luc describes the exposed road](desktop-low.jpg)](desktop-low.jpg) | [![Luc advises against fording](desktop-flood.jpg)](desktop-flood.jpg) |
| [![Luc recognizes the returning traveller](landscape-return.jpg)](landscape-return.jpg) | [![The detour on foot](landscape-detour.jpg)](landscape-detour.jpg) |

| A roof beyond Old Burn | The fading light |
|---|---|
| [![The innkeeper remembers Mirror Ponds](desktop-inn.jpg)](desktop-inn.jpg) | [![The innkeeper weighs the walk to Portage](desktop-evening.jpg)](desktop-evening.jpg) |

| After work | A storm during working hours |
|---|---|
| [![Hector and Abel at the counter](landscape-supper.jpg)](landscape-supper.jpg) | [![Taking shelter at the inn](landscape-storm.jpg)](landscape-storm.jpg) |
| [![Rafe talks about Joan’s cup](landscape-cup.jpg)](landscape-cup.jpg) | [![A lead to the broken cart](landscape-old-burn.jpg)](landscape-old-burn.jpg) |

| Wharf, 390 × 844 | Asking after Gideon, 320 × 568 |
|---|---|
| [![Directions upstream on a portrait phone](portrait-bend.jpg)](portrait-bend.jpg) | [![A compact portrait layout](small-storekeeper.jpg)](small-storekeeper.jpg) |

[![At the cases outside the store, 568 × 320](compact-detour.jpg)](compact-detour.jpg)

## The people of Alderwick

The 22 likenesses below come from the same portrait renderer as the conversation page. Hair, hats, aprons and coat colours share the village figures’ wardrobe.

[![Portrait sheet of all 22 villagers](portraits.png)](portraits.png)

## What changes

Each resident has a personal exchange and a neighbour they know. Their trade and individual interests supply two other subjects. Fourteen particular encounters can take the third place when the people, activity and location line up. Try meeting the same two workers over supper and when a squall has driven them indoors.

- River news follows the ford thresholds. After a flood, a fresh deposit of loose sticks on the west bank can become news until salvaged or lost.
- Road advice uses the atlas walk estimate from the green, including slope, pace, burden and detour. It compares daylight with both the walk to the sign and the additional crossing into the cabin woods. Conditions can change en route. Check the gauge and the warning at the sign.
- The Mill bend report reads the fishing pool, including catches, recovery, ice, current and feeding conditions. Inland reports draw on recent gales, soaked ground and the mushroom season.
- A villager may notice a wet coat, shivering, a heavy burden or exhaustion. Each remembers your last topic and when you discussed it. Recent questions can get a callback. Fresh warnings have priority. The next report is drawn from current conditions.
- The words are authored. People with similar work share some practical advice. Directions to neighbours describe public stops and errands, so somebody can move on before you reach them. There are no new map pins, quest logs, voice recordings, relationship scores or village transactions.

## Verification

Run `node tests/conversations.mjs` for the full roster, paired questions, encounters and changes in the world. Run `node tests/save.mjs` for journal migrations, validation and backups.

With a production preview on port 4193, run `node tests/folk-live.mjs` to walk up, ask a question, save and reload. Run `node tests/high-inn.mjs` to exercise the inn bed overnight. Run `OUT=/tmp/alderwick node tests/conversations-live.mjs` to render every test visit. Append a mode such as `desktop`, `portrait`, `small`, `landscape` or `compact` to select a subset. Set `URL` for another host.

The captures use Chromium with SwiftShader. Phone layouts and touch input are emulated. Physical device performance remains unmeasured.

### Results for b0a1e2b

- All 22 speakers produced four distinct choices in the ordinary workday check. The three-day schedule sweep found all 14 special exchanges. The paired encounter check withdrew Hector’s counter story when Abel was still walking.
- The browser run recorded 38 views across five layouts. All measured conversations fit without scrolling and left the centre of the scene visible. Fourteen of those frames are shown here. The portrait sheet is a separate render of the same SVG artwork.
- Tests exercised the clear-sky ford at low, deep and flooded levels, a return conversation, two workers together at supper and the same counter during a storm. The inn bench retained its action. The conversation test now checks that survival time advances while reading.
- A separate walk through the Workday scenario verified a touch greeting, keyboard and touch questions, autosave on farewell and a browser reload. A new game clears conversation memory. The journal suite covered upgrades from versions 1 through 11 and rejected invalid names, topic IDs and future timestamps.
