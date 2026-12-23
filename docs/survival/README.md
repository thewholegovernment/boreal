# Living at the cabin

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Original cabin walk](https://thewholegovernment.github.io/boreal/?legacy) · [Animation reference](../animation) · [Architecture](../../ARCHITECTURE.md)

![A lit hearth, the chopping wood stored for later and a bed beneath the windows](interior.jpg)

## Preparing for the cold

The [winter provisions guide](../provisions) shows how to smoke game, dry a harvest and use the larder under the cabin window. Select food in the chest and choose **Put by** to move it straight to the cool shelf.

Look under **Materials** in the cabin chest for cord snares and a box trap. The first hare run is upstream on this bank, near a stump below the falls. The [trapline guide](../trapping) shows how to turn a hare pelt and a deer hide into a lining for winter.

## Hoofprints in the meadow

The cabin chest holds the long gun and twelve shots. Follow [the hunting guide](../hunting) to read tracks, watch the wind and return with game. You can also observe animals without the gun.

## Supper at the bridge

Take the willow rod from the chest and follow [the fishing guide](../fishing) to the first pool. Clean a trout with your knife, roast it at the hearth or smoke it outside. The satchel shows how long the oldest portion will keep.

## A longer walk

[High Water](../crossing) begins at the ochre sign on the far side of the cabin bridge. Continue an existing journey to visit it. The first version of your save is backed up locally on migration. The landing and fork caches keep their contents independently of the cabin. Carry a drink, kindling and fuel. A cold night at the lean-to is harder than a night at the hearth.

## One way to spend the first day

Choose **New game → Begin**. The journey starts on a mild September morning in 1765. There are enough supplies to try the hearth immediately. The field guide is optional.

1. Approach the cabin steps. Use **E** or tap the prompt to enter. At the chest, take raw venison. Switch between Chest and Satchel to transfer one item or a whole stack. The indoor rack shares the chest's firewood. The outdoor pile beneath the eaves is separate.
2. Step outside. Gather the loose sticks in the clearing for tinder and kindling. Look for a bare tree with a broken top. Make three cuts, wait for the fall, then cut the trunk into two logs. Take one to the block to the right of the cabin, place it and split it into seven pieces, kindling and tinder. You can also set the log down and cut it with a hatchet. See [Making camp](../camping) for the bedroll, field fires and overnight storage.
3. Walk east toward the bridge. Step off the approach and down to the riverbank. Drink or fill the canteen. Look for berry bushes and golden mushrooms. Eat from the satchel.
4. Light a fire with flint and steel, a stick and tinder. Add firewood, boil the canteen water in the pot and roast the venison. If the flame dies but embers remain, add wood to rekindle it. A strong, sheltered fire is much more reliable in bad weather.
5. Check your condition. Warm wet clothes by the hearth and eat and drink before bed. At the bed, choose a duration or sleep until morning. The fire burns down overnight. Severe cold, hunger or thirst can wake you early.

| Action | Keyboard and mouse | Touch in landscape |
| --- | --- | --- |
| Walk and run | WASD or arrows, hold Shift to run | Drag the stick, tap the runner to change pace |
| Work, choose, stop | E, number keys in the list, E to interrupt | Tap the prompt, choose an action, tap Stop |
| Check condition | C or click the dials | Tap the rings or daylight dial |
| Eat, drink and equip | I or click the satchel | Tap the satchel and choose an item |
| Make camp | B, left and right to compare, 1 to begin | Satchel → Make camp |
| Stalk or lower a raised gun | Q | Hunt, Walk or Lower |
| Fire on the amber Steady cue | E | Fire |
| Pause and save | Esc | Menu at top right |
| Zoom | Wheel or + and −, R to reset | Pinch |
| Fullscreen | F | Settings → Toggle fullscreen |

The HUD rings drain toward danger. Stamina appears when spent. Condition shows exact readings, including accumulated hunger and fatigue. The pale section of the timepiece traces daylight between sunrise and sunset. When objects overlap, **Also nearby** cycles through them. The clock keeps running in the satchel, condition page, map, conversations and shops. Fires burn, food ages and the weather can change. Open **Pause** to stop time and sound.

## Gallery

These are unretouched captures of the WebGL scene and the actual interface. The desktop viewport is 1280 × 768. The landscape captures use Chromium touch emulation at 844 × 390. Select a picture for its full size.

| Desktop | Landscape touch |
| --- | --- |
| [![Main menu](title.jpg)](title.jpg) | [![Main menu on touch](touch-title.jpg)](touch-title.jpg) |
| [![Beginning a journey](new.jpg)](new.jpg) | [![Beginning a journey on touch](touch-new.jpg)](touch-new.jpg) |
| [![Autumn morning](hud.jpg)](hud.jpg) | [![Autumn morning on touch](touch-hud.jpg)](touch-hud.jpg) |
| [![Chopping standing deadwood](woodcutting.jpg)](woodcutting.jpg) | [![Chopping standing deadwood on touch](touch-woodcutting.jpg)](touch-woodcutting.jpg) |
| [![The satchel](inventory.jpg)](inventory.jpg) | [![The satchel on touch](touch-inventory.jpg)](touch-inventory.jpg) |
| [![Condition journal](status.jpg)](status.jpg) | [![Condition journal on touch](touch-status.jpg)](touch-status.jpg) |
| [![The cabin at dusk](interior.jpg)](interior.jpg) | [![The cabin at dusk on touch](touch-interior.jpg)](touch-interior.jpg) |
| [![Actions at the hearth](context.jpg)](context.jpg) | [![Actions at the hearth on touch](touch-context.jpg)](touch-context.jpg) |
| [![Roasting venison](cooking.jpg)](cooking.jpg) | [![Roasting venison on touch](touch-cooking.jpg)](touch-cooking.jpg) |
| [![The chest](storage.jpg)](storage.jpg) | [![The chest on touch](touch-storage.jpg)](touch-storage.jpg) |
| [![Choosing when to wake](sleep.jpg)](sleep.jpg) | [![Choosing when to wake on touch](touch-sleep.jpg)](touch-sleep.jpg) |
| [![Sleeping by a lit hearth](sleeping.jpg)](sleeping.jpg) | [![Sleeping by a lit hearth on touch](touch-sleeping.jpg)](touch-sleeping.jpg) |
| [![Exposure in a blizzard](critical.jpg)](critical.jpg) | [![Exposure in a blizzard on touch](touch-critical.jpg)](touch-critical.jpg) |
| [![End of a journey](death.jpg)](death.jpg) | [![End of a journey on touch](touch-death.jpg)](touch-death.jpg) |
| [![Pause menu](pause.jpg)](pause.jpg) | [![Pause menu on touch](touch-pause.jpg)](touch-pause.jpg) |
| [![Field guide](guide.jpg)](guide.jpg) | [![Field guide on touch](touch-guide.jpg)](touch-guide.jpg) |
| [![Settings](settings.jpg)](settings.jpg) | [![Settings on touch](touch-settings.jpg)](touch-settings.jpg) |

## Balance and implementation

- **Time.** A full day takes 53 min 20 s at normal speed. A minute of real play advances the clock 27 minutes. Sleep, rest, warming, cooking and labor spend additional game time. The shared clock updates the weather, fires and body in steps of at most one game minute when time accelerates.
- **Exertion.** The baseline awake rates per game hour are 2.65 hunger, 3.65 thirst and 4.25 fatigue. Physical activity and load increase needs. Cold costs food, heat costs water. At rest, hardtack offsets about ten hours of baseline hunger. Sleep reduces consumption and restores up to 11 fatigue points an hour. Stamina uses real seconds for responsive movement.
- **Warmth.** Wind, precipitation, damp wool, exertion, shelter and nearby heat determine thermal comfort. The room warms and cools gradually. Kindling gives 30 nominal fuel minutes and each piece of wood adds 120. Exposure to bad weather shortens an outdoor burn. The body tracks accumulated exposure before health declines. Steady rest with adequate warmth, food and hydration supports slow healing.
- **Carrying.** A satchel gives 26 kg of capacity, compared with 17 kg without it. A single 9 kg log rides on the shoulder with a 29 kg combined limit. Heavy loads reduce speed. A carried tool is selected automatically for compatible work.
- **Actions.** The proximity scan ranks nearby sites by distance and facing. The character walks to a clear stance and turns. Existing animation cues commit harvests, fuel transfers and meals once. Stopping before a transfer leaves its resources unchanged. Stopping afterwards keeps the result. Interrupted time-consuming work still costs the time already spent.
- **Saving.** One local journey per browser profile and origin. Save from Pause, or rely on autosaves every 15 seconds of play, on important changes and when hiding the page. Continue resumes from a living snapshot. A confirmed replacement keeps the prior snapshot under `boreal.survival.previous`. Clearing browser data removes both. There is no cloud sync. Test runs use a separate key.

The [survival modules](../../src/survival) separate the clock and body, supplies, local save, resource sites, interaction choices, approach routing and rig adapter. The [interface](../../src/ui) reads them through the field controller. To tune depletion and fuel, start in [sim.ts](../../src/survival/sim.ts). Add items in [supplies.ts](../../src/survival/supplies.ts) with an illustration in [items.ts](../../src/ui/items.ts). Tie effects to named animation cues in [activities.ts](../../src/survival/activities.ts). Changes to saved fields need a version migration.

## Developer access

In a journey choose **Pause → Developer** or press the backtick key. **Survival simulation** contains condition and rate sliders, invulnerability, unlimited stamina, travel, item spawning, fire state, harvest restoration, diagnostics and local save inspection. **Day length** controls the clock. The animation playground and legacy walk remain separate.

Try Summer morning, Hungry & dehydrated, Cold & wet in autumn, Exhausted after work, Winter · clear wood, Blizzard at the door and Recovery at the hearth. These edits affect the current journey and autosave. Use a separate browser profile to protect a playthrough. The winter case empties loose wood supplies.

## Verification

The simulation check compares the same exertion and weather sequence at 15 and 120 steps per second, with a tolerance of 0.15 points. It also tests four autumn days, dangerous sleep, wet cold, shelter, recovery, burnout and each cause of death. Browser tests use the actual world, approach logic and animation cues. They move between distant test sites with the developer positioning API and accelerate the middle of long days. The touch test uses Chromium touch input at 667 × 375, 844 × 390 and 932 × 430, including simultaneous steering and gathering.

### Cabin clearing render comparison

Linux cloud worker, headless Chromium 156.0.8078.79, ANGLE SwiftShader software renderer, Balanced, 844 × 390 at DPR 1, 759 × 351 drawing buffer. Day 252, clear at 09:00, clock held. Six warmup frames followed by 24 steps of rightward motion at 1/60 s. Measurements include a blocking one-pixel WebGL readback. Both runs reached the same point. The earlier version ran the original objectives. The survival build drew the new resources and started with an unlit campfire.

| Median per measured frame | Before, eb465e7 | Survival |
| --- | ---: | ---: |
| Main pass draws | 122 | 118 |
| Triangles | 233,190 | 247,836 |
| Submission time | 25.25 ms | 17.40 ms |
| Synchronized render time | 2,321.85 ms | 2,250.45 ms |

These short software runs measure rendering cost under emulation. The small timing change is within run-to-run variation. Physical phone frame rate, thermal behavior, Safari gestures and orientation lock remain unverified. To repeat, start a production preview, then run the following from the repository root.

```sh
CABIN=1 node tests/survival-bench.mjs
node tests/survival.mjs
node tests/survival-touch.mjs
node tests/survival-gallery.mjs
MOBILE=1 node tests/survival-gallery.mjs
```

## Limits and next tests

- Only the designated deadwood can be felled. Stumps stay put. [New windfalls](../firewood) appear well beyond the clearing. Storms can also bring down small branches. Berries and chanterelles return each growing season. The chest holds a little venison. You can hunt, trap and fish in either region.
- Water tracks treatment. Food except hardtack spoils over time. Temperature and storage both matter. Disease is deferred. Tool condition is reserved for later wear and repair. The coat changes insulation while keeping the original silhouette.
- Large wood loads use a representative carrying pose. Racks and shelves show a limited number of objects. Ground contact on steep or crowded terrain is approximate. Carrying a log between regions requires setting it down and cutting it into billets first.
- Check first-time navigation from the river to the cabin, winter fuel demand and a complete evening on physical iOS and Android phones before expanding the simulation.
