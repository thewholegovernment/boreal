# Boreal playtesting

[Open the lab](https://thewholegovernment.github.io/boreal/playtest.html) · [Launch or review a GitHub run](https://github.com/thewholegovernment/boreal/actions/workflows/playtest.yml) · [Play Boreal](https://thewholegovernment.github.io/boreal/)

## From a phone

1. Sign in to GitHub with write access to Boreal. Open **Boreal playtest** in Actions. The game also links there from **Developer → Playtest lab**.
2. Choose **Run workflow** on **main**. Keep **overnight**, **full** and **mixed** for the first night. Scroll to the end of the form and tap **Run workflow**.
3. When the run appears in the list, close the tab or lock the phone. GitHub runs the whole test. There is no nightly schedule, token to enter in Boreal or need to leave a device awake.
4. Return to that workflow and open the run. Scroll down to **Field report** on the run summary. Start with failed checks and the survival table. Tap a linked incident to prefill that trial in the lab. Choose **Run locally** to repeat it against the current release.
5. For screenshots, maps, saves and logs, download the **Boreal-field-report** artifact within 14 days. Extract it and open **index.html**. Keep the accompanying folders together. **summary.md** contains the phone summary.

A test runs until its work finishes. Even an overnight batch can finish in minutes. The default uses 60 simulations of up to 90 days each plus eight separate browser checks. Use **quick** with browser **none** for a light check after a change. Use **quick** browser coverage for the two new physical tests. GitHub Actions compute and artifact storage are subject to the repository's plan. No AI service, API key or paid model calls are involved.

The repository is public. All test saves come from synthetic browser sessions. Never attach a personal save to this workflow. The lab runs in its own page and reads no game save. **Run locally** uses one worker, needs an open tab, and runs the numerical portion only. Stop midway to keep completed trials. Save data downloads JSON.

## What to look for tomorrow

- **Red workflow.** Check the failed step, the field report and the corresponding folder in the artifact. A hard simulation fault or a browser failure fails the run. Browser checks continue after a failure so the same artifact can contain several independent issues. A timeout before reporting may leave only partial results.
- **Many deaths near one date.** Compare starting kits and personas with the same seed. Inspect the decisions, temperature, inventory and food mix before changing a rate. A bot may have missed an alternative food source, lingered too long or left camp unprepared.
- **Unexpectedly easy survival.** Compare mileage, nutrition sources, spoiled portions, trapping, reserves, number of sleeps and minimum health. A stationary survivor spending every day fishing tests a different question from an explorer.
- **Movement problems.** Check the cabin circuit's blocked moves and the return journey. Look for repeating choices or repeated failures in individual trials. A heatmap counts sampled visits and decisions, including stops. Bright cells do not necessarily indicate blocked movement. Home uses five-metre cells and High Water uses fifty-metre cells.
- **Visibility regression.** Open the Birch Vale pair and the seasonal views. The numerical threshold is a regression alarm. A readable silhouette, legible ground and a convincing forest edge still need human review.

## Scenario guide

| Preset | Players | Days | Starting season | Emphasis |
| --- | ---: | ---: | --- | --- |
| quick | 6 | 2 | Autumn | One of each profile |
| first | 12 | 7 | Autumn | First week |
| autumn | 12 | 75 | Autumn | Cold weather preparation |
| winter | 12 | 30 | Winter | Exposure and reserves |
| expedition | 12 | 14 | Summer | Portage, remote camps and return |
| exploration | 18 | 21 | Spring | High Water in the thaw |
| hunting | 12 | 7 | Autumn | Gun, charges, dressing and cooking |
| economy | 6 | 21 | Autumn | Carry surplus to Alderwick, trade at open counters and get home |
| wilderness | 6 | 30 | Winter | Live in the cabin woods, with no shopping or barter |
| annual | 6 | 365 | Spring | Long survival and calendar stress |
| overnight | 60 | 90 | Autumn | Mixed strategies into winter |

Presets assign a horizon and initial conditions. Each bot completes its current decision before checking the horizon. A fatal outcome ends the trial early. The starting season advances normally. Forced weather holds the selected weather. Natural weather uses Boreal's shared calendar. Player seeds vary behaviour. Repeating a date in the same build repeats the weather pattern. The seed increments by one per player.

**Newcomers** tend to miss supplies and prepare late. **Homesteaders** and **Cautious** players tend snares and try to smoke and store spare food before winter. **Hunters** favour hunting and check traps. **Explorers** and **Wanderers** travel farther with different levels of preparation. Mixed hunting, expedition and exploration presets favour relevant profiles. The standard kit permits a starting visit to the cabin chest. Lean removes packed firewood and venison and reduces water and bread. Outfitted tries to take hunting and camping gear and extra provisions, subject to capacity.

## Testing village trade and independent survival

Use the same two presets in the phone lab or GitHub Actions. The browser option **none** is enough for the numerical comparison.

- [Economy](https://thewholegovernment.github.io/boreal/playtest.html?preset=economy) sends each profile onto the Alderwick road once it has enough pelts or hides to justify a trip. Players pack from their own stores, camp on the way if needed and can turn back. They carry their goods to the counters, check actual opening hours and prices, and may buy supplies, food, a drink or a night at the Moon. Once their purse covers a meal, drink and bed, they can spend the surplus on repairs and permanent improvements. Buying a bed and completing a sleep are recorded separately. A round trip ends on the home side of the portage.
- [Wilderness](https://thewholegovernment.github.io/boreal/playtest.html?preset=wilderness) keeps each profile in the cabin woods with the ordinary chest, renewable wood, rod, traps and twelve starting charges. Players save powder for deer, preserve spare autumn food, draw on their larder and spend twenty minutes per repair maintaining their gear. A visit to High Water, trading at Pine Bank, a change of purse or a settlement order fails the independence check. Reaching the horizon is reported separately from staying independent. Try [225 days from autumn through the thaw](https://thewholegovernment.github.io/boreal/playtest.html?preset=wilderness&season=autumn&days=225) to test winter preparation.
- To compare the two under the same weather and daylight, set the same **Starting season**, **Days**, **Players** and **Seed**. Each player has an independent world and market. These profiles also differ in travel and preparation, so a survival gap alone cannot show what coin is worth.

The field report totals purse balances in pence and shows units filled against units requested. Each price tier requires a fresh quote. Sales at the premium price count only units the merchant actually took. Requests above a merchant's remaining demand or stock count once each, including partial fills. A second attempt at another counter counts as a new request. The last twelve orders appear under each trading player's details. The full trial JSON includes every requested quote, its price, remaining stock or buying limit, units exchanged, resulting purse and any refusal. A coin or item discrepancy is a hard fault.

The numerical route approximates walking between village waypoints and the time to shop. Transactions use the game's offer and exchange functions with actual pack limits. Nights use the game's booking and survival rules. The tests leave personal saves untouched.

## Reading a winter result

Use [winter](https://thewholegovernment.github.io/boreal/playtest.html?preset=winter) to test a January start with ordinary supplies. That group has had no autumn to stock a larder. It may stay in the cabin woods throughout the freeze. Check **Players entering High Water** before interpreting survival as evidence of safe travel.

- For travel under snow, choose **expedition** with **Starting season** set to **winter**. The bots pack canvas, a bedroll and extra fuel after making a lining. They can turn back on the trail. Look at camps, mileage and the crossing map.
- For the effect of advance preparation, start **overnight** in autumn. Its 90 days reach early winter. Choose **annual** to include the entire winter and spring thaw from a spring start.
- In each incident, compare warmth, shelter, clothing, fire, packed supplies and wood at home. Hearth minutes are nominal fuel. They do not guarantee a safe sleep. A bot may be cold with plenty of wood if it lacks tinder or sticks.
- **Frozen banks found** counts visits that reveal ice. The bot avoids further fishing trips in that area until thaw. These observations remain in the decision history but are excluded from the unsuccessful open-water fishing rate.

The policies use ordinary cabin supplies, real hunting charges, trap stock, fur work, the trader’s limited stock, and the woodland renewal clock. They learn deer runs on foot, search farther for fuel as local wood runs low, and portion cold-night sleep according to available heat. The seasonal decisions are in `src/playtest/run.ts`, with equipment and fire sequences in `winter.ts` and wood observations in `wood.ts`.

## Reproduce a finding

Use Node 22.12 or later in the repository. Set CHROME to the Chromium executable if needed.

```sh
npm ci
node tests/playtest.mjs
node tests/economy-bots.mjs
npm run playtest -- --preset quick
npm run playtest -- --preset economy --browser none --out /tmp/alderwick
npm run playtest -- --preset wilderness --season autumn --days 225 --browser none --out /tmp/cabin-woods
npm run build
npm run playtest -- --preset overnight --browser full
npm run playtest -- --preset expedition --seed 1767 --players 1 --persona Explorer --browser none --out /tmp/expedition
```

Use the recorded revision and the command in a trial's details for exact numerical replay. A Pages link always uses the currently deployed code. Choose a fresh output directory for comparisons. The default is the ignored playtest-results directory. The browser checks serve the existing dist directory on loopback. Rebuild after changing source. Re-run individual physical tests with a local preview and URL set to its base URL with a trailing slash.

| Output | Contents |
| --- | --- |
| index.html | Report, maps, findings, commands and recent decisions |
| results.json | Revision, configuration, aggregate run data and browser results |
| trials/SEED.json | Trajectory samples roughly six hours apart, action counts, counter orders, visit cells, findings, pack and recent decisions |
| roam/ | Browser route, control pulses, interactions, actual game saves and screenshots |
| sight/ | Staged recovery save, comparison, measured visible pixels and recovered view |
| seasons/ | Paired measurement log and gameplay views of solid objects and seasonal forest |
| Other browser folders | Logs for touch, hunting, camping, fishing and High Water travel |

The CLI stores each completed trial before starting the next. The latest 18 decisions and first example of each finding type are retained, up to eight types. Browser saves are ordinary game-format snapshots. To inspect one locally, open an isolated browser profile on the same build with **?test&survival**, put its JSON string in the **boreal.survival.test** local storage key and call **window.boreal.saves.resume()**. Use **window.boreal.ui.close()** and **window.boreal.draw()** to inspect the frame. The stepped test client advances with **window.boreal.step(1/30)**. Keep that test profile separate from normal play.

## Where the model ends

The numerical players use real needs, clock, fire, cooking, drying, spoilage, trap and fishing rules, inventory limits, trail planning and the game's activity effects. They score actions with local observations, remembered sites, imperfect choices, load, daylight and risk. The model approximates travel between points, cabin entry, shelter placement, spotting, aim, timing a bite and work duration. It does not simulate every actor, trap site, resource renewal, collision, dialogue or animation. A run can die from a policy error. Never infer human death rates from the table.

The browser circuit steers with the movement keys, senses nearby actions and taps the HUD. It varies the route with the starting seed, tries side steps after obstruction and checks yields and save restoration. Birch Vale stages a downed deer and uses the actual controls and animation to recover it. The other six checks exercise existing deterministic journeys in fresh sessions, including an actual hunt, fishing, a camp and an overnight return via Alderwick. They use their own fixtures independently of the numerical weather, season and kit. These are stepped Chromium tests with touch emulation. They cannot measure physical phone performance.

## Birch Vale recovery

The original camera and zoom are unchanged. These images show a staged downed deer approximately 3.2 metres from the player in the same autumn stand. The first frame disables the new canopy logic. The second shows it after settling.

| Shoulder clearance alone | Dense canopy and recovery opening | After dressing |
| --- | --- | --- |
| [![Before](before.jpg)](before.jpg) | [![After](after.jpg)](after.jpg) | [![Collected](recovered.jpg)](recovered.jpg) |

At 415 × 706 CSS pixels, Chromium with SwiftShader measured **0 of 476** reference deer pixels before and **455 of 476** after. The test draws the scene with the deer present and absent at a frozen instant and counts pixels whose summed RGB change exceeds 36. A second pair omits tree batches for a reference. At least 75 reference pixels and 70% visibility are required. The automated approach also checks receipt of five portions of meat.

The broader opening follows the projected coverage of leafy crowns. It eases outward in crowded stands, favours the direction of travel when stalking and narrows as the forest opens. A short sightline connects the player to the nearest recoverable carcass and fades away between 6.4 and 8.4 metres. Live animals, expired carcasses and distant kills cannot trigger that extra opening. Bare branches, rocks, lower trunks and terrain can still obstruct a particular angle.

![Cabin circuit after a pickup](first-find.jpg)

## Example morning review

| Phone launch | Visit maps | One recorded death |
| --- | --- | --- |
| [![Phone launch](lab.jpg)](lab.jpg) | [![Two heatmaps](maps.jpg)](maps.jpg) | [![Timeline](incident.jpg)](incident.jpg) |

The example below used the earlier policy in revision `368da28`. [Try those Newcomer settings with the current policy](https://thewholegovernment.github.io/boreal/playtest.html?preset=overnight&days=90&players=1&persona=Newcomer&season=autumn&weather=natural&kit=standard&seed=1813). The player ran out of accessible food and alternated searching with failed attempts to sleep. Review the stock, known food sources and danger restrictions before changing the depletion rate.

The first full local batch on revision 368da28 used 60 players beginning at seed 1765 with standard equipment and natural autumn weather. It took 106.6 seconds for 4,653.9 simulated player-days on the four-CPU Linux workspace with Node 24. This figure excludes the browser suite. Eleven players reached the horizon, 32 died from exposure and 17 starved. Ten of the eleven finishers used the Hunter policy. Roast trout contributed 75% of nutrition. Investigate access to alternate winter foods, tending fires and whether the bots use their reserves before drawing conclusions about balance. These are correlated trials on one weather calendar.
