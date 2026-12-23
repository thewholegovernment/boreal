# Building the woodland

## Revisiting a place

Use regional history for changes that must survive a trip away. Place a [flood catch](src/changing/banks.ts) on the slack side of a bend, within arm's reach of dry ground. Check both low and flooded water and leave the red closure marks visible. The six slots have permanent save indices. Adding another requires a migration. Keep the dark reed bed in place when the pale kindling is gone.

Keep clear space around timber and both log landings. The eventual moss and young spruce are visual changes only. Harvested chanterelles can fruit once more after a week and sustained warm rain. Their second window is only three days and must fit the original patch's season. See [field notes](docs/changing-wilderness).

## Wildlife passages

When placing an animal, walk its approach at normal zoom. Leave room for the watcher as well as the animal. Use [swimming courses](src/living/waterCourses.ts) for sheltered coves and pools. Check the outer ellipse including a trailing companion, and keep an exit above open water. For [feeding runs](src/survival/ranges.ts), test adjacent paths in both water states with `node tests/high-ecology.mjs`. Drinking runs end on a shallow bank facing open water. Append stable IDs without changing existing terrain reservations. The current saves allow 64 persistent animals across both regions and 59 are assigned.

## The cabin walk

The origin sits outside the cabin. The watercourse enters from the north, drops into a pool near (13, −16), passes under the bridge at (16, −1) and bends southwest. Westbound paths lead into mixed woodland. The climbing route leaves the far bridge landing, winds east and doubles back to the ridge at (14, 27). The overlook and cabin deliberately share a camera sightline. Red cloth on stone cairns identifies the ascent in both directions.

## High Water

Keep the ochre sign at (23, −2.1) clear of the original lookout path. The connecting walk ends at (−25, 3) in a second coordinate space. The left bank divides at (−11, 1). Its short route crosses the gravel sill at Z = 1. The bridge route climbs north to Z = −18 and passes the lean-to before rejoining the low trail. The canoe and its inverted hull can be seen from the approach to the water. Leave broad sightlines to the gravel, the two red gauge bands and the next stretch of worn earth.

Edit `src/crossing/roads.ts` for paths and `land.ts` for water level, bank profile and walking surface. The first eight harvest serials here are 1000–1007. Never recycle serials or assign them by array order. Use `scene.ts` for stands and collision, `props.ts` for fixtures. Test each bank on foot and keep an escape route open if the water rises with the player in midstream. Run the [crossing checks](docs/crossing) before changing the bend, rails or cache clearances.

The [earlier river country](docs/river-country) occupied ±104 m around the bend. It remains the heart of a 2,000 × 2,400 m region, including water and cliffs. Long Lake widens upstream of the bridge. Its upper sill at Z = −94 closes at the same stage as the original ford. The southern log crossing at Z = 79 remains open. Test both approaches to the post, including a wet return from Three Sisters through Birch Vale. Reserve level pitches away from the main tread. Keep the trail clear under the near edge of the canopy with `stands.ts`. The original outlying harvests live in `outlands.ts`.

Keep the overview and detail pages in `src/ui/chart.ts` legible at 667 × 375. Geometry follows the terrain and route data. Labels, stamps and notes are placed by hand. Run `node tests/river-walk.mjs` for the ten trail sections, flood retreat, and resource access, then `node tests/river-post.mjs` for the camp and chest.

### Beyond the portage

Use [the basin plan](docs/high-water/plan.md) for the design intent and `src/high/land.ts` for the current banks, islands, slopes, fords and decks. Follow Long Lake north to the gorge and Slate Falls. Mirror Ponds and the burned skidway lie to the west. The eastern route climbs from the post to Three Sisters. South of the portage the freight road passes White Meadow and Fir Cathedral. The low cut across Beaver Flats floods at a stage of 0.62. Keep the bridge alternative and a retreat to the nearer bank open.

Edit `src/high/roads.ts` for assisted trails. Share exact junction coordinates and check the atlas in both directions. The regional overview, north and south sheets and Alderwick street plan sit alongside the original portage sketches. Reserve casting space, animal runs and pitches through `src/high/places.ts`. Preserve the serial assigned to each harvest candidate even when a neighbour fails its habitat check.

Alderwick occupies the west bank around (350, 980). Edit `src/high/villageRoads.ts` for building footprints and side lanes. The landing reaches east from (380, 990). Keep both public doorways open from the south and check the inn bed at (350.6, 968.3). The 15 buildings include nine homes counting the detached farm. [Nine households](docs/inhabitants) share them. The farm supplies produce, the waterfront moves freight, and people from the mill and forge meet under the crescent after work. The Moon Tavern, Moss General Store, Bell’s Forge and the striped fur stall by the landing trade for coin. Pine Bank still barters. Keep the public floor and the walk from the bar to the iron stove clear. Move counter sites in `survival/merchants.ts` together with the architecture, shifts, atlas and bot waypoints.

[Local knowledge](docs/conversations) should survive a walk to the place described. Recheck the wharf route to Mill bend, gauge colours, the timber bridge, the sign at Portage and the lean-to at Mirror Ponds after moving a landmark. Keep individual memories close to a resident’s craft, household and regular haunts. A direction to another person should leave room for them to have moved on.

Use the cottage thresholds from `high/villageRoads.ts` and put walking links in `folk/lanes.ts`. Test the whole link, including the last step into a field, against the baked fences and trees. Keep public aisles open. Add timed departures in `folk/roster.ts`, leaving enough time to carry a load on foot. Reserve a distinct place to stand during bad weather. Check quiet hours as well as the busy crossing around the well.

## Beyond the paths

Keep the original circuit intact. A player who leaves it can follow the main channel north to the mere, cross the western brooks, pass through the burn scar or climb onto the eastern granite. Use changes in canopy, ground cover, grade and water to orient the traveller. Keep the outer stands free of new objectives.

| Area | Inspection sites | Features to preserve |
| --- | --- | --- |
| Northwest | Mere, Brook, Birch hollow | Broad water, a shallow crossing and pale deciduous trunks |
| West | Old pines, Glade, Fen | High branches, a sunny gap and low wet banks with reeds |
| Southwest | Burn scar | Broken snags and uneven open ground |
| East | Black spruce, Granite crown | A dense evergreen stand and open shelves among fractured stone |

For a new stand, define the centre and radii of its influence in `wilderness.ts`. Blend it into adjacent patches through species weights, spacing and height. Add any rock belts before planting. Register trees for spacing, add matching trunk circles, and reserve open ground around each entry in `wildPlaces`. Keep the named sites in `land.ts` and `wilderness.ts` unique. Both lists feed the developer menu.

## Make a new route

1. Sketch the start, destination and intermediate views in XZ metres. Decide which canopy gaps reveal the next step. Place a named inspection point in `landmarks` on open ground. Keys populate the developer menu automatically.
2. Define or edit an array in `trails` in land.ts. Each point has X, Z and half-width in metres. A typical trail uses 0.85–1.15 m. Share a point at a fork. The distance field paints worn ground, admits steeper trail slopes and protects landings from undergrowth. Keep segments below 10 m where possible. The distance query skips segments far from their first point. If the route leaves the central area, expand the path sampling bounds in `terrain.ts`.
3. Sculpt the underlying field with smooth transitions before placing props. A gradient over 1.06 blocks ordinary ground. A narrow trail corridor allows up to 1.46. Always inspect the screen projection. A technically passable south-facing climb can compress to a sliver from the gameplay camera.
4. Use the helper functions in region.ts to place landmark trees and rock clusters. Reserve the projected corridor toward the camera, which lies to the southeast. Adjust the foreground thinning tests for the new route. Preserve layered stands behind it. Include a few distinctive species groups near turns. Edit the explicit cairn sites to mark important changes of direction.
5. Check the obstacle overlay and try the approach in both directions. A mesh moved without its placement record leaves a stale collider. For fixed props use the terrain contact painter before the first render. Removable props need their own attached shadow. See ASSET_CATALOG.md for the parameter conventions.
6. Walk the new segment from the preceding decision point at ordinary zoom with the HUD hidden. Repeat at dusk and in landscape on a phone. Test winter cover, fog and rain. A landmark teleport can conceal an unreachable route. Run the flood fill and the original round trip with `npm test`.

## Water and height changes

Keep the main stream inside a valley. `riverX(z)` and `riverWidth(z)` give one centre and half-width per latitude. The mere and pool widen this channel. `level(z)` holds the lake surface nearly level before the descent. Use the same lip and toe coordinates in water.ts when moving the fall. Adjust the cliff, impact pool and submerged stones together.

The two tributaries run east. Each entry in `brooks` has a source X, endpoint X, reference Z, gradient and ford positions. `brookZ` and `brookWidth` shape the channel. `bank` measures distance to the nearest water edge, positive on land. `waterLevel` blends the tributary toward the main river. The bank and ford queries currently choose one brook per hemisphere. Revisit that assumption and their spatial bounds before adding another channel.

Mark a ford with a shallow bed, open approaches and a clear view of the far side. Check `shallowFord`, the collision overlay and the rendered surface together. Ice leaves the same fords and bridge passable throughout the year. Keep deep water closed in every season.

The bridge runs along X. Move its deck variables, landings, rails, trail and inspection point together. Check the deck against both bank heights and walk across without steering corrections. Preserve playable slopes on each side. The outer hills close the region near 100 m on each axis. Keep natural barriers inside the 108 m collision limit. Terrain extends to 133 m to frame the edges. Check the widest camera view and the boundary assertion in `tests/reach.mjs` after any expansion.

## Change the starting region

The landmark names, trail index 0, bundle list, goal coordinates, camera framing and automated route targets are specific to this composition. For a different region, supply new placement data, move the reset and goal checks in main.ts, and update the route assertions in tests/routes.mjs. Changing a seed affects several downstream placements. Inspect all the landmark views again. A new biome can reuse the height queries, tree species, building parts and water materials independently.

## Working forest

Reserve some broad, gently sloped ground off the travelled line in each region. `src/sightlines.ts` limits the height of young trees along the near edge of selected clearings at generation time. Check a proposed camp before entering it, then inspect the sleeper and the fire from normal play. Keep sightlines legible without widening a shader mask. The original High Water timber uses serials 1100–1103. Outer candidates use separate ranges beginning at 100000 and 200000.

The original 304 resource placements and their permanent serials live in `src/survival/homeHarvests.ts`. Their rendering and harvest stages live in `src/survival/resources.ts`. Additions need stable site IDs across saves. Standing dead spruces have split bare tips and stripped bark. Leave a working radius of 1.4 m and clearance for the trunk to fall. Preserve a walkable approach to the block, east eaves, porch and river banks. The entrance links two local coordinate spaces. Furniture, interior standing positions and collision footprints belong together in `interior.ts`.

## Fishing banks

Place a stable ID, region, stance and yaw in [fishingBanks.ts](src/survival/fishingBanks.ts). Local +Z faces the water. Check the bank approach, back cast, open float position about two metres out and landing path at high and low water. Allow a short turn or step inland to set down the board. Keep the rod, hands and cork visible at walking zoom. Use naturally open shorelines. Preserve the existing camera and foreground occlusion rules.

## Wildlife ranges

Add a stable ID, species, region, antler flag and an ordered list of world XZ positions in [ranges.ts](src/survival/ranges.ts). Check every segment at both river extremes with the player's collision query. Leave a clear approach near the first trail and a lateral sightline from a stalking distance of six to eight metres. Inspect it at walking scale and at phone width. Give startled animals room to break away from the path. The first whitetail leaves the south path near the fir below the berries. The falls hare leads along the bank. See [the field guide](docs/hunting).

## Hare runs and the cabin frame

Each [run](src/survival/runs.ts) uses its snowshoe hare's range ID. Place the stance on open ground with the trap 0.62 m forward, close to the print trail. Check on foot at low and high water. Give the traveller a memorable landmark in the journal entry. A run has no permanent marker. Keep loose equipment passable. The hide frame has five small collision circles across its rails. Check the cabin entrance, mushrooms, hand contact and a clear view of the stretched skin from the regular camera after moving it.

## The harvest year

Berries and chanterelles in both regions have individual ripening and closing dates derived from their permanent placement serials. Keep serials stable. Empty berry bushes remain useful landmarks in winter. The year boundary clears only edible plant harvests. Each patch must still come into season. The cabin’s cool shelf sits under the rear window, within reach of the bed and hearth. [Winter stores](docs/provisions) counts food here and in the chest. Anything left across the river has to be brought home.

## Windfall openings

Each [opening](src/survival/windfallSites.ts) needs a unique permanent ID, dry ground, a clear length of about 2.5 metres along local X and an open approach from local −Z. Check both standing points at 0.854 m and 0.48 m. Keep the cabin woods sites at least 35 metres from the door. Check High Water during a flood. A new fall must leave room for pitched camps, dropped loads and unclaimed timber. Only active sites reserve camping space.

### Pine Bank

One resident keeps a storehouse on the western fringe of the home woods. Blue cloth ties the footpath to the trade goods at the counter. The abandoned wintering post and its finite cache in High Water are separate from Pine Bank and the new village downstream.

### Experimental watershed

The [terrain survey](docs/survey) is independent of the cabin and High Water. Its place names and scale are provisional. Gravel Ford is the low point of an eastbound traverse from Western Spruce through an old burn, Poplar Hills, The Stair and Windward Heights to East Hollow. Deep water separates the banks away from the gravel bar. The northern lake bluff and southern sedge flats give the river different silhouettes on either side of the crossing. Use river level as the vertical datum.

For a longer expedition, put a reason to stop or leave the trail beyond the first ridge. Returning by the same route should let a traveller recognise the terrain from the opposite side. Keep the tread readable without lining it with flags. The survey's cairns belong to the player.

The separate East Hollow survival trial starts at the Western Spruce post. Four surveyed sites sit behind the trail at Cinder Wood, Gravel Ford, Granite Woods and East Hollow. Keep their order and coordinates stable across saves. The windward crossing has no ring on the crest. Its last sheltered departure point matters. The eastern camp holds a finite abandoned outfit that gives a traveller a reason to reconsider their pack weight before returning.
