# Building the woodland

## Route plan

The origin sits outside the cabin. The watercourse enters from the north, drops into a pool near (13, −16), passes under the bridge at (16, −1) and bends southwest. Westbound paths lead into mixed woodland. The climbing route leaves the far bridge landing, winds east and doubles back to the ridge at (14, 27). The overlook and cabin deliberately share a camera sightline. Red cloth on stone cairns identifies the ascent in both directions.

## Make a new route

1. Sketch the start, destination and intermediate views in XZ metres. Decide which canopy gaps reveal the next step. Place a named inspection point in `landmarks` on open ground. Keys populate the developer menu automatically.
2. Define or edit an array in `trails` in land.ts. Each point has X, Z and half-width in metres. A typical trail uses 0.85–1.15 m. Share a point at a fork. The distance field paints worn ground, admits steeper trail slopes and protects landings from undergrowth. Keep individual segments short, preferably below 10 m. The distance query skips segments far from their first point.
3. Sculpt the underlying field with smooth transitions before placing props. A gradient over 1.06 blocks ordinary ground. A narrow trail corridor allows up to 1.46. Always inspect the screen projection. A technically passable south-facing climb can compress to a sliver from the gameplay camera.
4. Use the helper functions in region.ts to place landmark trees and rock clusters. Reserve the projected corridor toward the camera, which lies to the southeast. Adjust the foreground thinning tests for the new route. Preserve layered stands behind it. Include a few distinctive species groups near turns. Edit the explicit cairn sites to mark important changes of direction.
5. Check the obstacle overlay and try the approach in both directions. A mesh moved without its placement record leaves a stale collider. For fixed props use the terrain contact painter before the first render. Removable props need their own attached shadow. See ASSET_CATALOG.md for the parameter conventions.
6. Walk the new segment from the preceding decision point at ordinary zoom with the HUD hidden. Repeat in dusk lighting and landscape on a phone. A landmark teleport is useful for checking a composition but can conceal an unreachable route.

## Water and height changes

Keep the stream inside a valley. `riverX(z)` and `riverWidth(z)` define the centreline and half-width. Positive `bank(x,z)` means dry land. `level(z)` defines the surface elevation. `ground` carves the bed and transitions out through the damp shore. Use the same lip and toe coordinates in water.ts when moving the fall. Adjust the cliff, impact pool and submerged stones together. The river assumes one X interval at each Z. A new tributary or meander crossing its own latitude needs a more general water representation.

The bridge currently runs along X. Move its deck variables, landings, rails, trail and inspection point together. Check the deck against both bank heights and walk across without steering corrections. Preserve playable slopes on each side. Keep accessible terrain inside the outer hills and river gorge. Check the map edges when extending the footprint.

## Change the starting region

The landmark names, trail index 0, bundle list, goal coordinates, camera framing and automated route targets are specific to this composition. For a different region, supply new placement data, move the reset and goal checks in main.ts, and update the route assertions in tests/routes.mjs. Changing a seed affects several downstream placements. Inspect all the landmark views again. A new biome can reuse the height queries, tree species, building parts and water materials independently.
