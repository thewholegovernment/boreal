# Runtime architecture

## Entry and frame

Vite builds one static application with relative asset paths for project Pages. The entry in `index.html` supplies accessible controls, inline icons and a loading view. `src/main.ts` creates the WebGL 2 renderer, camera and home region. All artwork is local. Versioned local saves are scoped to this browser and origin. No service or account is required. The animation playground loads a separate local script and stylesheet on demand. Use `?legacy` for the original cabin objectives.

The frame advances simulation and renders the new state. Time is measured in seconds and capped at 0.1 per frame to prevent large jumps on tab changes. Travel subdivides into steps of at most 1/60 s. The player slows if sustained frame times exceed the cap. Position and velocity are separate from the animation rig. The rig receives actual distance travelled after collision resolution. `src/player.ts` builds tailored cross sections, hierarchical joints, a gait clock and a two-link solve per leg. The root is anchored to the walking surface.

`src/input.ts` maps keys, wheel, joystick, pinch and independent action touches into movement and actions. The joystick captures its own pointer. The collect button accepts a second pointer without waiting for a synthetic click. The movement vector is rotated through the negative camera yaw. Focus loss clears held input. Running is a hold on keyboard and a toggle with the stick.

## Travel between regions

A single `Day` owns the traveller, pack, home, running clock and High Water catchment. Use `day.env` for calendar controls, `day.air` for local exposure and the current HUD, and `day.fire` for the active fire. `src/crossing/basin.ts` samples the upstream front 90 minutes early, shifts the temperature down two degrees and increases wind. Manual weather applies everywhere. Calendar, solar angle, snow and ice coverage follow the same underlying environment. The water level follows rain and thaw with a 58-minute rise and 315-minute recession time constant. The river, three fixed fires and portable fire rings keep evolving without a loaded destination.

Opening a trail sign calls `assessJourney` in `src/survival/journey.ts` once per menu view. It walks a copy of the body and world forward in one-minute steps, with up to two extra minutes for approaching the post. It checks the same thresholds as the simulation, including exposure accumulated before departure. The frequent proximity scan skips this forecast. A warning puts **Stay here** first. Only an explicit choice at the western sign sets `riskHome` on a travel request. That walk can pass the automatic danger stops while injury and death still apply. The choice ends with the action and is absent from saved state.

The sign starts a cancellable walk using the long-action clock. Every elapsed interval counts, including interrupted trips. A successful last interval moves the existing player root, resets the camera and saves the destination. On the first outbound walk, `src/crossing/build.ts` advances scene construction in batches tied to travel progress. Cancelling leaves partial geometry private until the next attempt. `play.crossing()` finishes any remaining stages synchronously for a direct load, developer jump or arrival. This spreads the work across the walk. Neither construction nor its interruption awards supplies or moves the traveller. Both exteriors reuse the directional light, sky light and shadow map. Only the current exterior submits scenery or runs visual updates. Keep the world geometry separate from the small saved state in `day.reach`.

Version 3 adds camps, dropped loads and a single bedroll and canvas. On the first Continue from an older version, validate the migrated data, then keep the original text under the corresponding suffix from `.v1` to `.v10` before writing the new save. Version 1 also needs the region, river level, shelter fire and two trail inventories introduced in version 2. The cabin chest, all three caches, camp stocks and the traveller share a single ownership check on gear. Each transfer passes its actual container to `Stores.transfer`. Never copy a stored item to seed a new region. Tests use a separate key ending in `.test`.

## High Water terrain and storage

The original bend keeps its placement seeds. `crossing/roads.ts` supplies both the terrain pigment field and the river sketch. The trail sampler bins segments into 10 m squares, while the scene indexes trunk, rock and harvest colliders in 6 m cells. The entries reference the original collision records so a harvested snag can shrink in place. Ground tiles and brush share the same bank and height functions as movement. Water shading and collision use the same flood stage.

`Day.upstream` drives the catchment. `trailAir` copies it into a reusable local sample before applying ridge cooling and the wind multiplier. The traveller and nearby scenery see that sample. An unattended fire uses the wind at its own campsite. Travelling to a different hillside cannot change runoff or how fast the rest of the forest receives fresh timber.

Save v9 gives the wintering post its own inventory. The food age array keeps camp entries in order, followed by the post and finally the larder. Migration inserts the new entry once. Preserve that order in `Day.storage`, validation and restoration. The [regional tests](docs/river-country) include an occupied v8 campsite, a v9 round trip and an emptied post.

### Streamed High Water

The expanded basin stays in the saved `crossing` region. The portage retains its original coordinates. The central ten by ten tiles belong to `src/crossing`. The old slopes grade into the outer surface between 95 and 118 m from the centre, measured on the larger of the two horizontal axes. At 120 m the terrain, water and movement queries pass to `src/high`. Keep this edge aligned to the 24 m grid.

`high/basin.ts` reuses the survey's worker queue, 36-tile limit and renderer. The stream skips the central squares. A separate seven by seven neighbourhood supplies interactive trees, branches and forage. `high/places.ts` assigns stable serials to two candidates per cell before ground and habitat checks. Rebuilding the neighbourhood reads the harvest ledger. Active work keeps its targets until the action ends. Save v10 retains the existing region, camps, drops and clocks. A cold load checks outer terrain before tiles arrive and falls back to the portage for invalid footing.

`high/village.ts` builds Alderwick in parcels on approach. A jump into town completes outstanding parcels before collision checks. The street plan feeds terrain painting and the atlas. House walls, props and fences have their own 8 m collision index. The inn and store use the outdoor scene and shelter checks. Their roofs and near walls lift at the entrances. The bed and benches use ordinary rest actions.

Alderwick’s `folk/roster.ts` derives household routines from the date, with variants for frozen ground, ice and storms. `folk/lanes.ts` builds a shortest path table over the settlement’s own footpaths on first use. Each walker in `folk/routine.ts` keeps two endpoints and metres travelled along that link. Normal walking uses elapsed seconds. A large clock change, a new visit or a load reconstructs each current leg using the standard 0.45 in-game minutes per second. Walkers can turn around during storms. The roster and gestures use no save slots.

`folk/index.ts` checks the view and cutaway before posing a resident. `figureArt.ts` batches each outfit on a 14-joint skeleton. In `figure.ts`, arms solve to grips on the tool and the walk cycle follows distance. Work poses, sound cues and forge sparks sample a common clock with rests between bouts. `ui/context.ts` offers a greeting within 2.55 m of a stationary resident in the same room. It appends Talk after existing choices when a survival interaction has priority. Use `play.crossing().outer?.residents()` in the test harness to inspect the last render.

`ui/atlas.ts` previews the path found by `high/roads.ts`. Matching vertices form junctions. Estimates sample the climb and current walking speed. Rising water adds drag on the flats, especially off the tread. `high/walk.ts` steers ordinary movement at 1× or 3×, with manual steering, a new danger or a blocked path ending assistance. Travel keeps spending time and supplies. The separate sign journey between home and the portage retains its own risk check.

### Frontier economy

- `survival/merchants.ts` owns customer positions, opening shifts and forge weather. The village publishes each counter as an ordinary trade site. Its distinct ID keeps Pine Bank on the established barter path.
- `survival/market.ts` quotes prices and available quantities from the journey clock, local conditions and finite buying or selling lots. Use `offers` to display and `trade` to requote and settle. Never cache a balance or food queue in the UI. `wanted` supplies the atlas and the speakers. Supply is evaluated on demand with integer minutes. There is no merchant tick.
- Goods settle immediately. Meals, drinks and commissions commit on the action cue. The room uses `Day.inTavern` in the ordinary exposure step. Bed hire commits once on arriving at the pallet or uses a prepaid pass. The cabin hearth and trail fires continue evolving separately.
- `survival/gear.ts` shares work speed, wear and field care between game and bot. Condition belongs to each unique item across storage. A maximum wear penalty lets any tool remain serviceable without a town visit. Resolve a repair only when the animation finishes its twenty simulated minutes.
- Save v13 adds a purse in whole pence, a paid-through time for one sleep, bounded market lots and three fittings on `Stores.quality`. A version 12 journey keeps its original bytes as a backup when resumed. Include new lot IDs in migrations if an offer is ever removed.
- [Economy and Wilderness](docs/playtesting) run in an isolated worker or Actions. Confirm the UI path separately with `tests/market-live.mjs`.

### Conversations in Alderwick

The field kit opens a conversation over the running world. Only the nearest stationary speaker is eligible. On selection, project their position through the last camera matrix to place the panel. A first greeting lets the traveller turn at rest. Movement cancels the turn. `folk/talk.ts` builds four pairs of questions and answers once per visit. A visit samples the village roll once. The UI keeps the follow-up on the same button and uses the modal keyboard and touch handlers.

- Add a resident to `folk/roster.ts`, then supply a short introduction and personal exchange in `voices.ts` and a link to a neighbour in `neighbour.ts`. Extend the public stop descriptions for new destinations. Update the roster tests.
- Keep shared reports in `tidings.ts`. Use the same source as the gameplay action. For example, Mill bend calls `pool`, and Portage uses `plan`, the atlas estimate and the same `trailMinutes` as the western sign. Avoid forecasting a guaranteed arrival.
- Put an encounter tied to an activity in `moments.ts`. Check both workers have reached the right place for a shared exchange. A shelter diversion can put someone in the right room at the wrong time.
- Save v12 keeps only the last topic and elapsed survival minute per full resident name in `Day.conversations`. The first conversation records an introduction. Asking a question updates the entry and leaving invokes the existing save path. Continue backs up v11 and starts its conversations empty. Migrate the keys explicitly if a resident or topic is renamed. Never persist rendered answers or a snapshot of the weather.

## Portable camps

`Day` owns the records defined in `survival/camp.ts`. The reference point is the bed centre. The open side faces local +Z and the fire is 1.95 m forward. An empty ring retains its original reference point after packing the bedding. Store region and local coordinates together. The load and camp ID sequences are independent. The ledger checks ownership of tools and the unique shelter kit across storage and pitched sites.

`survival/pitch.ts` runs on opening the selector or changing style. It checks the footprint, fitted slope, waterline, routes, nearby objects and approach. It ranks sites by foreground visibility, distance and shelter from the current wind. The camera frames a real model while the journal pauses time. A revision counter requests one redraw per changed preview. Cancel discards the preview. Only the completion event in `fieldwork.ts` exchanges carried gear for a site.

`play.ts` rebuilds interactive sites on region or load changes, resolves the nearest ring and tests the footprint under the traveller. `sim.ts` uses the local wind direction, upwind terrain and fly orientation. It advances exposed rings in both regions during sleep, work and travel. The travelling body leaves the starting fire and windbreak. The simulation never reads a rendered mesh. `campView.ts` reuses a small pool of visible models, including during preview. The standalone weather shader clips precipitation under the one erected fly.

## Fishing and food storage

Version 4 adds the rod, a small pool record per visited bank, and a freshness table. Each stock owns sorted absolute spoilage times in survival minutes. The save order is pack, chest, fork, landing and then camps in ledger order. Validate counts, dates and rod ownership across every container. As of v7 use `Stores.addFood`, `removeFood` and `transfer` for all perishables. Moving a stack takes the oldest portions first. `Day.advance` expires all stocks when the clock crosses a minute, including during travel and sleep.

`survival/fishing.ts` uses `day.air`, the local river level, the bank ID and its attempt count to choose a drift. On splash, record the attempt. The accelerated wait advances the ordinary body, fire and weather simulation. The strike window runs in animation seconds. The landing clip's `support` cue commits the fish and its replacement time together. The save contains only committed results. The next visit compares those deadlines to the same survival clock. The simulation runs without a loaded river mesh.

`angling.ts` adapts the existing studio clips after blending. It joins the bent pole to the traveller's hand and the cord to the actual water level. `rises.ts` creates a translucent plane on demand near a live pool. The smoking rack in `smoker.ts` reuses the active exterior and light. `provisions.ts` supplies timed choices. Only the roast cue or a completed batch changes food. `approach.ts` checks the ground under both feet of the cleaning board.

## Animation playback

Opening the [animation playground](docs/animation) pauses the main loop's world step. The same renderer presents a second instance of the traveller on a studio stage or in the paused woodland. The original character is hidden until the lab returns control. Its pose, goals, weather and gameplay camera remain intact. Closing the lab disposes the inspection geometry, lights and controls. It invalidates the world shadow cache for the first resumed frame.

`Director` in `src/animation/director.ts` samples the current clip, blends the previous pose during a transition and emits timed cues. `rig.ts` solves limbs after tool transforms produce hand targets. The [catalog](docs/animation/catalog.md) lists actions, stances, props, durations and cue names. The controller has no dependencies on survival or resource logic.

## World contract

| Module | Responsibility |
| --- | --- |
| land | Authored path polylines and mathematical height, bank, river and slope queries |
| region | Central trail, seeded placements, resource and cairn sites, deliberate clearances |
| wilderness | Outer stands, marshes, open pockets, rock belts and inspection sites |
| terrain | Ground mesh tiles, a shared continuous painted material, small repeating brush strokes, baked contact shadows |
| trees and flora | Species meshes, painted botanical atlas, spatial instance groups, batched ground cover, timber and leaf motion |
| rocks and water | Ring lofts, fracture, weathering, current, plunge jets, foam and spray |
| cabin | Timber construction, masonry, fittings, hearth, bridge, tied wood, trail timbers and cloth |
| world | Scene assembly and per-frame delivery of camera, elapsed time, quality and environment state |
| environment and climate | Solar calendar, seasonal growth, forecast, precipitation and surface conditions |
| lighting, air and weather | Sun, moon, shadows, fog, precipitation, pollen, edge shading and selective occlusion |
| environmentUI and presets | Developer controls, fixed inspection conditions and the quick light switch |
| travel | Water, slope, structure, rail, stone, trunk and fallen timber collision plus debug geometry |

The scene is a Y-up metre space. X increases east, Z south. Placement reads the same analytic height field that drives travel. The mesh approximates it with triangles. `floor` substitutes the bridge deck. `navigation` bins trunks and boulders into 5 m cells, inflates footprints for a 24 cm player radius and tries sliding along one axis on impact. Small ground detail is walkable. Stair timbers follow the underlying slope. Snow and ice leave height, collisions and crossing rules unchanged.

## Time and climate

`main.ts` advances a single `Environment` on each simulation step. Its calendar has 365 days and rolls into the next year at midnight after day 365. Clock speed is simulated minutes per real second. At the default speed of 1, a day lasts 24 minutes of running simulation. At speed 0, the calendar holds while movement and animation continue. The quick light switch eases to afternoon or just after the current sunset.

The sun follows local solar time at 48° N. Declination and hour angle drive direction, day length and the dawn and dusk blends. Day of year controls growth, colour change and leaf fall. These curves run independently of the current storm.

`climate.ts` blends deterministic six-hour forecasts across the year. Temperature partitions precipitation into rain and snow. In automatic mode, `Environment.advance` integrates surface wetness, snow cover and ice in steps of at most a quarter of a simulated hour. A direct date change via `seek` starts from seasonal estimates. A manual weather override isolates a chosen effect for inspection. Wind bearing is the direction of travel clockwise from north. Renderers use the shared XZ components to keep their movement consistent.

`presets.ts` bundles a date, hour, weather and surface state for repeatable comparisons. A preset pauses the calendar and disables automatic weather while keeping the camera, player and objectives in place. Restore both automatic weather and a running clock to observe natural transitions.

## View and lighting

The orthographic camera has fixed 24° yaw and exponential tracking, a small velocity lead and a baseline 40° downward pitch. It looks more steeply into the switchback. A line of height samples toward the eye increases pitch where a foreground rise threatens to cover the traveller. The view eases wider and shallower near the overlook to frame the cabin and river. Free inspection stores position, zoom and pitch in three session-only slots. The camera reset returns to follow mode.

A hemisphere light supplies sky and ground fill. Sun and moon share a directional light and a shadow camera snapped to texel boundaries. Balanced refreshes faint shadows every third frame in heavy cloud, with early invalidation on major changes. Low reuses its shadow map between updates and retains a contact shadow under the player. The building and geology use a screen-space cutaway only where the surface is closer than the player. Tree leaves use alpha coverage and the same principle with a wider soft edge. Keep the ground opaque. A sightline through it exposes the clear colour.

The artwork uses sRGB source colours and linear lighting. Shared materials and shader extensions rely on Three r180 chunk names. A dependency update should include browser shader compilation, a comparison of the botanical atlas and water, and a check of the shadow pass.

## Tools and tests

The ordinary URL runs requestAnimationFrame. Appending `?test` exposes `window.boreal` and leaves stepping under test control. `step(dt)` advances the game, `draw()` renders a frame and `state()` returns objective and position data. `environment` exposes the same clock and weather state used in play.

`tests/play.mjs` checks landmark positions and rejects blank output. `reach.mjs` samples connected ground on a 0.5 m grid from the cabin and checks for escapes. Its area estimate can miss narrow gaps. `clock.mjs` checks the clock controls, solar direction and midnight rollover. `environment.mjs` tests the developer controls and advances a full year twice at different steps. `routes.mjs` sends keyboard events along the trail and checks three pickups, the lookout and the return. First-time wayfinding still needs human testing.

`tests/mobile.mjs` sends multitouch through the Chromium protocol. `tests/motion.mjs` samples advancing frames with synchronous pixel readback. `tests/gallery.mjs` captures unmodified browser output. The developer panel in ordinary play includes landmark travel, collision and performance views, light, bookmarks, camera and objective reset. Rendering statistics come from the Three renderer's main pass and exclude the extra shadow draw cost.

## Survival time

The survival entry creates one Day and its Environment. The legacy circuit is available via `?legacy` or the developer panel. Standard `?test` keeps exercising this circuit. Use `?test&survival` to step the playable world deterministically. Run `node tests/simulation.mjs` for simulation checks and `node tests/survival.mjs` against the preview server.

`Survival.step` advances weather, calendar, indoor temperature, both fires, clothing moisture, body heat, needs and health together. Regular play spends 0.45 game minutes per second. Fast activities specify elapsed game minutes, with integration intervals of at most one minute and checks for danger between intervals. The caller must use the actual elapsed amount returned by step. Sprint and carry stamina during ordinary movement use real seconds so that day length can change independently. Concentrate balance changes in `src/survival/sim.ts`. Hunger, thirst and fatigue measure unmet need. All three rise toward 100. Stamina is bounded by the current physical condition.

## Interactions and persistence

`play.ts` owns approach, orientation and action playback. `activities.ts` defines requirements, work cost, clip and transfer cue per action. For new resources use the same ID on the site and its ledger entry. Run effects at one named Director cue or once on completion. Collision-aware approach routes are local to each target. Cancellation discards uncommitted effects. Sleep and cooking advance the same clock used for weather and burning fuel. `supplies.ts` owns the item catalog and capacity rules. Gear condition travels with each unique tool, even while stored.

`save.ts` stores a versioned snapshot at `boreal.survival`. Save when state changes, on hiding the page and every 15 seconds of play. Keep the last living save on death and archive the previous snapshot locally when starting over. Snapshots contain the results of completed cues. The transient pose, camera, debug flags, time multiplier and action queue reset on resume. Load into the existing instances and restore the resource ledger in place. The test route uses a separate save key. When evolving the schema add migrations before shape validation and preserve old site IDs or migrate their ledger entries.

## Interface

The field controller in `src/survival/field.ts` separates input capture (`screen`) from stopping the simulation (`paused`). A gameplay panel holds movement and trail assistance, including extra 3× steps. Simulation, drawing, autosaves and ambient audio continue at the ordinary play rate. A panel may return a refresh function, called up to four times a second only while visible. Time-sensitive actions recheck the current state at confirmation. Pause, its settings and guide, the title flow and death suspend play. Opening a map or expedition plan from Pause resumes time until Back. `src/ui/context.ts` ranks choices from the active sites. It rescans on deliberate input so a stale prompt cannot collect an old target. On touch, consume the compatibility click to avoid immediately dismissing a newly opened list. `book.ts` requests work from the same controller as world interactions. It commits equipment and transfers through Stores. The title uses a separate evening light sample. Only suspended screens reuse the stationary scene until a resize or settings change.

Run `node tests/survival-touch.mjs` to exercise the interface at phone sizes and `node tests/survival-live.mjs` to check the ordinary URL and real-time loop in a disposable browser profile. The [survival guide](docs/survival) documents captures and the benchmark.

## Wildlife and hunting

`survival/ranges.ts` defines the feeding paths. Each range ID owns one persistent animal in `Day.wildlife`. Save v5 adds those records, the unique long gun, its loaded flag, loose charges and game products to the existing journal. A loaded charge contributes to the gun's mass in every container. During migration introduce the kit in the cabin chest once.

`wildlife.ts` advances distance, alertness and flight in animation seconds. Tracks age and harvested ranges recover on the survival clock. At most fourteen prints and sixty-four escape points survive per animal. An animal returns by retracing open bends. Faraway ranges advance in coarse steps and other regions catch up when visited. Local wind carries scent toward the animal when its displacement from the hunter has a positive projection onto the wind vector.

`hunt.ts` creates temporary sites for prints, visible game and recoverable animals. A sight test samples the interaction region's terrain and collision footprints. Committing a shot requires the animated muzzle event. Test for cover again there and save the charge, alarm and result together. Dressing awards the meat and hide together after checking time, carrying capacity and the knife at completion. On resume discard temporary poses and selection state.

`huntMotion.ts` adapts the existing rig for crouched movement, aiming, reloading, reading sign and dressing. `signs.ts` owns the animal throughout the handoff to the knife sequence. `beasts.ts` builds one skinned mesh per visible animal on demand. Two instanced batches draw prints near the player. The display reads the heading stored in a print and switches to local wind after a few paces. See [the illustrated controls and tests](docs/hunting).

## Trapping and the hide frame

Save v6 adds `Day.line`, containing up to three deployed traps and a single drying skin. Continue introduces two cord snares and one box trap in the cabin chest. Count the traps in all stores and on the ground together. Save the time and note of the last visit separately from the live state of a trap. The journal uses only the visit record. Validate each catch against the same hare's removal time in `Day.wildlife`.

`sim.ts` calls the optional minute hook once per crossed minute, including travel and accelerated work. `trapline.ts` advances each armed set in its region's weather, using dawn, dusk, bait and the presence of the traveller. The run ID links it to one hunting range. Trapping marks that hare as harvested, and shooting the hare delays a catch until the range recovers. A catch spoils after a day. Keep its record until the trapper clears the set. The cabin frame always dries in home weather.

`furwork.ts` builds the context choices and checks ownership, room and the current target again at completion. Only the completed work transfers gear or products. Mid-action saves retain elapsed time. The next visit starts a new motion. `Stores.insulation` combines one worn lining with the existing clothing. See [the route, timing and reproduction steps](docs/trapping).

## The larder and winter provisions

Save v7 appends a food-only larder after the camps in the freshness table. Continue validates the old page, keeps a copy under the corresponding version key (for example, `boreal.survival.v6`), carries over the fish queues and dates previously undated food at migration. The separate stock and date tables must agree exactly, including empty stacks. A stock holds counts. Its object identity keys its sorted queues in `foodDates`. Use the store methods for pickups, bait, meals, transfers and developer spawns. Directly changing a perishable count breaks this invariant.

`Day.advance` calls `tendFood` once per elapsed game minute. At mild temperatures an ordinary portion ages by one minute and the absolute deadline can stay put. For other conditions, add the difference between one and the local ageing rate to each deadline, then remove expired portions. The sort order holds because the adjustment is the same for every portion of a given kind in that stock. Camp and trail stocks use their own basin. The chest uses room temperature. The larder mixes outdoor and indoor air and slows drying losses. Estimates divide remaining life by the current rate. A change of storage affects future ageing only.

`provisions.ts` defines the outdoor batches and shared preparation logic. The work clock and fire run before the completion event. Recheck the stock, expiry and fire at the event. A single exchange replaces the oldest portions with lighter food, retaining a penalty for stale ingredients. `smoker.ts` shows the batch and `morsels.ts` adapts the existing bite gestures. Neither owns any inventory. The [guide](docs/provisions) gives timings, the shelf-life table and reproducible tests.

## Renewable wood

Save v8 keeps `Day.woodland` separate from permanent tree records. Each basin has two fractional accumulators for sound timber and small branches. `tendWoodland` samples both regional climates every elapsed survival hour. Each whole unit can create at most one opportunity. It is spent even if the woods are full. Locations compete by a deterministic score of hour and permanent ID. A collected site has its own long wait in survival minutes. Neither the year boundary nor changing a calendar preset advances that wait.

`resources.ts` registers a pair of interaction sites per opening. Only the untrimmed spruce or the log can be active. The final hatchet impact changes the stage to log. The lift cue or final field stroke marks it spent. `woodRevision` refreshes the active set after a change and restore forces a rebuild. Both regions use the same ledger with distinct serials. The [winter trials](docs/firewood) compare supply with hearth demand.

### Pine Bank

The survival world clears a corridor around pineRoute.ts before meshing. pineBank.ts installs trail markers and allocates the shop and resident on approach. barter.ts reads a shared allowance from three optional v9 records. An exchange rechecks stock and capacity at the heft cue, spends one item through the appropriate stores API and records both balances together. Survival minutes determine the next delivery. Inspecting the menu has no side effects. Run node tests/post.mjs against a preview with URL set to its root including the trailing slash. Set OUT to redirect gallery captures.

### Outdoor sound

src/sound.ts unlocks Web Audio from user input during survival play. Wind, foliage, rain, water and fire share a three-second stereo noise buffer. Independent filters follow the current region, shelter and fire distance at roughly 10 Hz. Travel distance drives footsteps. Wood impacts and gun reports use animation cues. Sound runs on real time during accelerated activities and never changes simulation state. Test the production preview with URL set to its root and node tests/sound.mjs to meter the browser output and exercise the saved touch setting.

### The Changing Wilderness

Save v11 adds `Day.changes`. On migration leave the new history empty. Keep every existing harvest, including loose logs. Treat undated stumps as fully weathered and require an observed harvest before awarding secondary forage. Validate the new fields against the survival clock and permanent ledger before restoring either. [Tests and field views](docs/changing-wilderness) cover the return journey.

- [History](src/changing/history.ts) samples both regional climates once per whole survival minute, after runoff. It uses the same callback during sleep and travel. Save moisture, wind stress, one dated gale and one soaking date per watershed. A climate seek changes the lighting and seasons independently of elapsed time.
- [Storm debris](src/changing/stormView.ts) follows the local tree sample in the existing exterior group. A tree seed and storm seed determine placement. Rebuild a bounded opaque batch on sample, cover, age or season changes. Passable ground and slope tests protect cliff edges. No per-twig save data or collision entries.
- [Shallow pools](src/changing/ruts.ts) use the same metre coordinates across fixed and streamed soil shaders, with one shared 128² byte texture and the river's rain rings. `Environment.pools` is derived. Boot marks reuse the local snow footprint buffer. Only the underlying soil state persists.
- [River deposits](src/changing/banks.ts) record time above the closure mark, crest, last recession and one collection time per site. Approach and capacity are separate from claiming the sticks at the pickup cue. [Bank art](src/changing/bankArt.ts) retains only the nearest deposit, releasing its meshes on departure.
- [Harvests](src/survival/resources.ts) stamp the felling stroke. [Cut dates](src/changing/cuts.ts) are capped at 128, with entries over 120 days pruned at the next cut. The render path reads the dates of visible stumps only. First mushroom harvests are eligible until a second picking or the annual reset. Each date requires a corresponding ledger entry.

### The Living Wilderness

The survival controller owns [one exterior group](src/living/index.ts). It uses the current floor, collision tests and cached local trees. An eight-metre move refreshes the sample. Relocation, the title and the animation lab detach it. Animal poses advance on the action clock. Seasonal and habitat decisions use the existing Day. The shot and wood impact cues carry through to the next render. Wildlife never asks for camera movement or additional cutaways.

- [Land](src/living/woods.ts) uses a bounded set of rigs. A weak map in [trees](src/trees.ts) pairs each visible stand's instances with the actual stem profile for climbing and perching.
- [Water](src/living/water.ts) shares one wake pass and a pool-aware trout with the fishing grounds. [Air](src/living/air.ts) batches seasonal debris and insects. Shared wind pressure moves grass and branches in both colour and shadow passes.
- [Huntable animals](src/survival/wildlife.ts) keep the existing range IDs and saved track history. Each new run has a unique ID. The optional bed fraction defaults to standing on old saves and adjusts the shot line with the body. Off-screen deer advance on surveyed runs. A fleeing animal has to retrace its actual turns.
- [Sound](src/living/audioField.ts) pans on the camera's right axis. Nearby events retain their world position as the listener moves. One worker synthesizes the short mono voices after unlock, with a time-sliced fallback. The continuous beds, volume control and mute state still belong to [the mixer](src/sound.ts).

## Separate terrain trials

The free survey and East Hollow expedition retain their own watershed. The main High Water basin uses the shared streaming machinery with its own geography and ordinary camp siting.

### Streaming terrain survey

`?survey` loads `src/survey/app.ts` instead of booting the survival or legacy world. The app uses the same player, sound, lighting, controls, environment and weather. It advances the environmental clock only. The survey never opens the journey journal. `markers.ts` persists the coordinates of up to 32 cairns under `boreal.survey.marks.1`. This tests a change that has to survive unloading a place. Position, time and base geometry are transient.

- `land.ts` owns the watershed, route and landmarks. `tile.ts` samples each 24 m square at 0.5 m intervals in world space. A border of extra heights gives adjoining edges the same normals. Planting uses a seeded 3 m lattice with neighbouring cells included for shade. Each plant has a single owner. Footing and roots use the same triangle diagonal as the ground mesh.
- `stream.ts` maintains a 6 × 6 window with a 2 m margin against repeated reversals. Each focus change releases old tiles, requests the nearest missing ones first and discards stale worker replies. The integer key combines signed tile indices as `i * 1024 + j` within this bounded valley. Revisit the key before extending the north to south range to 1024 tiles. Landmark jumps wait for a full window. Walking pauses if a 44 m margin around the player is incomplete.
- `worker.ts` transfers vertex arrays for one square at a time. The main thread fallback builds one square per animation frame. `view.ts` reuses shared materials and ten tree batches. Each eviction removes trees, collision data and scene references and disposes the tile's geometry. The number of resident squares is bounded. Their memory use varies with stand density.
- `guide.ts` plots the eastbound trail profile. Walking samples the actual change of height in the direction of travel. Deep water and cliffs block the route, while shallows and ascents slow it. The optional trail follower steers the same controller as manual input.

[Survey checks and gallery](docs/survey) include the whole traverse, stale requests, boundary continuity and marker restoration.

### Relief at the edge of a tile

Each survey tile samples two extra metres on every side. The worker compares each height with opposing samples one and two metres away and scales the result by the slope. The signed byte per vertex is positive on a crest, close to zero on a plane and negative in a hollow. The ground material uses that field to separate sunlit turf from sheltered soil after snow deposition. The walking gradient still comes from the terrain itself.

`ledges.ts` uses the same field to group loose stone. The rock generator can fit a projecting base before it computes normals. Extra collision circles cover exposed parts near walking height. The guide's inspection points are independent of the planting clearances. [Matched portrait views](docs/survey/relief) show the result.

### Overnight expedition

The cabin planner calls `prepare` in `survival/expedition.ts`. The first departure creates four permanent rings and one finite outfit. Later trips reuse them. Save v10 retains the cabin transform, adds the trail transform and appends the four new food queues after the existing larder when the first trip begins. Migrations keep the old version in a backup key. Each renderer opens the same journal and checks the last saved value before writing. Continue routes an active expedition to `?expedition`. Only the western post offers a home transition. The free survey never opens this journal.

`survey/work.ts` uses the same Day, approach solver, articulated rig, animation cues and food and fire choices as the main game. Timed work spends minutes as it proceeds. Cancelled actions keep elapsed time. Trail fire clocks tick outside the tile window and when back home. The rings share the home weather front. The climb above 50 m increases wind and lowers the felt temperature through the existing terrain exposure model. The four fixed sites use the lowland climate for food and fuel.

`survey/itinerary.ts` samples the path and grade in each direction. The danger check runs on copies of the traveller and weather, sampling ridge exposure along the way. The optional fast pace repeats the ordinary movement and simulation steps up to three times per rendered frame, with a stream readiness check between steps. The trial uses no time skip for travel. See [the expedition test and screenshots](docs/expedition).

## Playtesting and canopy visibility

The [playtest lab](docs/playtesting) is a separate Vite entry. Its worker and the Node runner bundle the same seeded TypeScript policy and recorder. Simulation trials own independent Day instances. Only the browser suite instantiates the real scene, acting through test sessions isolated from the ordinary save key. The manual playtest workflow has read access to the repository and writes summaries and short-lived artifacts. It cannot change game tuning or publish the game.

The main game reuses the living wilderness tree sample for [canopy coverage](src/canopy.ts). At intervals of about 190 ms or after half a metre of travel, it projects local crowns onto 63 samples around the player. One shared pair of shader uniforms controls the wider opening and the projected recovery segment across all active tree batches. The forward colour pass removes upper foliage and its supporting twigs. Depth materials for shadows, collision geometry and wildlife detection stay unchanged. A camera jump or region change resets easing. Run tests/playtest.mjs, tools/playtest/sight.mjs and tests/living-sight.mjs with MEASURE=check when changing these rules.
