# Milestone review

## The frontier economy

[Four counters and a working tavern](docs/economy) give a traveller reasons to carry surplus into town. Compare an independent winter with a series of trading trips. Watch for stock that stays plentiful, outfitted traders with nothing left to save for, and travellers leaving shelter without enough fuel to get back. Preserve a complete livelihood outside the money economy.

## The Human Frontier

**For a later conversation pass.** Instant replies make the exchange feel weightless. Try a short, varied beat or a glance before the speaker answers. Keep repeated questions quick to advance.

[Alderwick’s first households](docs/inhabitants) have daily work, walks, greetings and places to meet after dark. Follow a worker from home to a shift and back, try an arrival during bad weather and test how well people can be recognized on a phone. [Situational conversations](docs/conversations) now let travellers ask about the road, the river and who is still at work. Try returning in a second season or when a familiar face has taken shelter. A field journal could preserve selected directions in the speaker’s own words, with the date heard so an old river report never masquerades as current news.

## The Changing Wilderness

[Matched revisits and test report](docs/changing-wilderness) cover storm damage, rain pools, muddy tracks, driftwood, second fruiting and aging cut sites. Next, observe an unassisted crossing after a flood. Check whether the gauge, reeds and dry wood communicate different water levels, and how often a returning player notices a changed clearing. Measure storm travel on a physical phone before increasing density.

## The Living Wilderness

[Field notes, gallery and checks](docs/living-wilderness) cover deer routines and family groups, woodland and water encounters, spatial audio, seasonal movement and restrained sightlines. Test on a physical phone during a long crossing, including muted play. Review the interval between sightings away from familiar banks before adding more species.

## High Water regional expansion

The [expanded basin](docs/high-water) brings the survey's scale and terrain streaming into ordinary survival. The cabin sign still reaches the original portage. From there the traveller can follow either shore, make a camp off the trail, cache supplies or take the freight road to Alderwick. The village provides shelter, seating and a bed. Its workshops and waterfront now have working residents. Coin changes hands at Alderwick. Pine Bank keeps the original barter terms.

Next, observe a first visit and an unassisted return in worsening weather. Compare food, water, shelter choices and wrong turns on the low road and the freight road. Check draw time, memory and first approach to the settlement on physical phones. Track whether the stove, mill or cargo suggest actions that the game cannot offer yet. The relevant regression checks are `tests/high-walk.mjs`, `tests/high-camp.mjs` and `tests/high-inn.mjs`.

## Survival milestone

The cabin now has a walkable interior, working hearth, food stores and a bed. The woods contain harvestable timber, kindling and food. Weather and the passage of time now affect health, hydration, hunger, warmth, fatigue and stamina. The [survival review](docs/survival) contains the current gallery, balance notes and verification results. The original objective route remains available through Developer. The notes below describe that earlier milestone.

[High Water](docs/crossing) adds the first journey beyond the cabin woods. It includes two routes over one river, two persistent caches, a shelter fire, an overnight stop and a finite supply at the canoe landing. The first survival saves migrate on Continue.

[Portable camping](docs/camping) adds outdoor sleep and storage in both regions. The traveller can stop before the river, build a fire and leave supplies for another trip. The gallery includes a measured comparison of foreground cutaways on foot. Check whether a newcomer can choose a dry site with enough daylight left for firewood.

[Fishing and preservation](docs/fishing) gives travellers a renewable food source in both regions. Check whether first-time players can find a rise at the cabin bridge, recognise a bite and bring a smoked catch home before committing to more food sources.

[Wildlife and hunting](docs/hunting) adds deer and snowshoe hares in both regions. Before adding species, test a second hunt after a storm. Check whether players can recover a lost trail and decide when to spend a scarce charge. Pine Bank offers a finite supply of replacement charges.

[Trapping and hide work](docs/trapping) gives the traveller a reason to circle back, even without another shot. Test a week of visits to the falls and the ridge. Watch how often a catch spoils before the traveller returns, how easy it is to find a set in winter, and whether the lining is worth preparing before the first snow.

[Winter provisions](docs/provisions) brings the harvest home. Test three consecutive cold days with ordinary depletion. Check the cost of smoking a batch against keeping the hearth going through the night. Keep track of how often a warmer coat saves a trip for fuel.

[A winter wood run](docs/firewood) adds dispersed windfalls, occasional fresh kindling and a hearth reserve in Winter stores. Test whether people learn a few routes for gathering and can recognise a fresh fall in snow. Check the effort of carrying a single log home against splitting it on site before changing pack limits.

[The river country](docs/river-country) extends High Water around Long Lake, the eastern wintering post, Beaver flats and the Old Burn. The post offers limited supplies and persistent storage. No one lives there. The six-page sketch lets the traveller plan a circuit and check both fords.

Next, observe an overnight outing without developer travel. Can a first-time visitor find the post, pitch on high ground and get home after the Narrows flood? Measure first entry and repeated crossings on real phones. Check how long the twelve charges at Pine Bank last and whether a hunter can find the blue trail without directions.

## Previous wilderness milestone

The northern wilderness now extends well beyond the original homestead, mixed woods, stream, pool, falls, bridge, climbing trail and overlook. Timed daylight, forecast weather and four seasons share a single calendar. The same clearings change gradually with snow, ice, wet ground and individual tree growth. The traveller can walk, run, gather three bundles of fallen wood and make the round trip to the lookout. There are alternate routes and more bundles than required. Completion leaves the scene open for exploration. The cabin is exterior only.

The strongest composition is [the clearing at dusk](docs/screens/dusk.png). Window light and fire form a pair of warm anchors around the figure. The traveller’s pale sleeves still read against the ground. In the [lookout view](docs/screens/lookout.png), the same cabin, fire and bridge establish how far the traveller has climbed. The [forest](docs/screens/woodland.png) gets its depth from overlapping sprays of leaves and needles, varied heights and a darker floor under the trees. The local foliage cutaway preserves a small walking corridor through that density.

The [animation library](docs/animation) is available in Developer. The studio stages chores, hunting, rest and reactions independently of game state. Use its joint and interaction markers to check new clothing and tools against a range of poses. Before connecting actions to gameplay, check target alignment on slopes, safe interruptions, handedness and clothing clearance on a physical phone. Keep event consumers outside the rig.

## Original visual review and changes

Early camera tests compared a 35° view from the opposite side of the cabin, a 43° oblique view and a steep 52° view. The first crowded the door with trees, the last flattened the façade. The default settles near 40°. The actual clearance from roofs, trees and hills matters more than one pitch everywhere. Iteration on the scene included the following passes after the initial playthrough.

1. Added fine ground grain, path-edge stone clusters, more contrast in wooded routes, aligned wood bundles with slopes and added local contact shade. Stabilized sunlight in shadow texel space. Added directional edge light and floating pollen.
2. Removed a terrain cutaway that opened pale holes beneath the player. Regraded the ascent and screened crown heights against the climbing route. Moved the waterfall landing, reduced sightline obstructions at the bridge and opened the overlook toward the cabin. Replayed the route and tested simultaneous touch input.
3. Reintroduced selected windbreaks above the now open trail, embedded shallow timber risers, added red cloth to the cairns, strengthened vegetation at the water and adjusted camera framing around the homestead and escarpment. Inspected the final gallery at normal zoom.

## What the tests establish

- Strict TypeScript, production bundling, local Chromium readback, simulated keyboard travel, collection and return, and a deployed-page check through GitHub Actions. Objective tests drive roughly 1,200 simulation steps, with the route selected in advance. They cannot measure a first-time player's sense of direction.
- Chromium touch emulation at 844 × 390 CSS pixels checked running, independent action and joystick touches, pinch zoom, clean mode, restoration, the developer reset and entering fullscreen. The gallery also includes a device scale factor 2 landscape capture. Physical phones were unavailable.
- The navigation flood covers 34,062.5 m² on a half-metre grid and reaches all 19 landmarks. The same method found 5,504.75 m² in the checkpoint. These are estimates of connected walkable area.
- Clock and calendar tests check midnight rollover, pause and the solar arc. The annual simulation visits every weather category and compares surface and sky conditions at two different step sizes.

## Rendering measurements

The cloud Linux CPU ran Chromium 156 with SwiftShader, touch emulation at 844 × 390 CSS pixels, DPR 1, Balanced quality and 0.9 render scale. Each sample in `tests/motion.mjs` advances six 1/30-second simulation steps, renders once and waits on a synchronous one-pixel readback. Each median uses eight samples after a warm-up frame. Draw and triangle counts exclude the shadow pass. The timings include that pass and the software renderer’s readback cost. Samples were recorded before the last fog adjustment to distant smoke, glows and bundle shadows. They do not establish frame rates on GPUs or physical phones.

| Walk east from | Median elapsed | Draws | Triangles |
| --- | ---: | ---: | ---: |
| Original cabin afternoon · `396e3c4` | 2,073 ms | 152–158 | 273,504–287,768 |
| Expanded cabin afternoon | 2,217 ms | 122–125 | 223,157–236,440 |
| Old pines · winter dusk and heavy snow | 2,981 ms | 86–89 | 181,653–186,326 |
| Cabin · winter dusk and heavy snow | 1,760 ms | 125–129 | 239,850–251,942 |

The afternoon median rose about 7% despite lower submission counts. In heavy cloud Balanced refreshes the faint directional shadows every third frame or when invalidated. A previous run under the old pines with every-frame shadow updates had a median of 3,691 ms. Both snow runs use the same winter dusk preset. The cabin run includes direct fire and window illumination. The forest run stresses overlapping foliage beyond the reach of those lights.

## Remaining limitations and priorities

1. Benchmark startup time, peak memory, frame times, battery and thermal behaviour on recent Android, iOS and desktop GPUs. Asset painting and mesh construction happen on the main thread. Consider preprocessing the terrain material or moving construction to workers after profiling. Low trades detail and dynamic shadows for cost.
2. Observe first-time players on both routes. Strong foreground cuts can still show stippled edges. Distant ledges sometimes project close to the bridge. At dusk, dark patches and the small bindings can hide a bundle at wide zoom. A steep southern climb can appear shorter than it is. Check the player against obstructions away from the marked routes.
3. Check rapid direction changes and foot placement across irregular rock margins. Very tight pivots can slip, and knees may overlap the coat briefly. Terrain, stepping timbers and elliptical colliders approximate some irregular edges. The river uses painted currents and analytic wakes. It has no dynamic reflections or fluid simulation.
4. Test landscape orientation lock, Safari's fullscreen fallback, safe areas, page resizing, simultaneous touches and PNG handling on real devices. Watch for accidental browser gestures. Preserve browser play without fullscreen.
5. Observe whether first-time visitors can read nearby obstacles while losing track of the way home. Compare the same approach to the cabin during summer, twilight and a winter storm. Calibrate seasonal rates against a chosen northern North American region before attaching gameplay consequences.
6. Snow depth, freeze and wetness are normalized estimates. The renderer varies coverage by surface, warmth, exposure and shelter. There is no volume-conserving snowpack, meteorological data feed or load-bearing ice simulation. High Water closes low crossings during floods while the main bridges remain open. The 365-day calendar repeats its weather pattern and omits leap days. Point lights have limited range and cast no additional shadow maps.

## Streaming terrain prototype

The [separate survey valley](docs/survey) established the scale and relief treatment for High Water. It remains available as a free walking trial. Next, check frame pacing, memory and sustained battery load on physical phones over the entire trail. Test off-trail sightlines on both sides of the ridge.

[A night in East Hollow](docs/expedition) remains a separate expedition with four fixed rings and their caches in the cabin save. Compare a lightly packed crossing with a loaded homeward walk. Before extending the valley, test the leg between Granite Woods and East Hollow in late autumn. Record how often players turn back, leave loads or push on after sunset. Use that evidence to place an off-trail alternative or add sheltered ground.
