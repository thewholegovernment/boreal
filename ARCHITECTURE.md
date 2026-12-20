# Runtime architecture

## Entry and frame

Vite builds one static application with relative asset paths for project Pages. The entry in `index.html` supplies accessible controls, inline icons and a loading view. `src/main.ts` creates the WebGL 2 renderer, camera and one region. All artwork is local. There is no service, runtime asset fetch, account or persistence layer.

The frame advances simulation and renders the new state. Time is measured in seconds and capped at 0.1 per frame to prevent large jumps on tab changes. Travel subdivides into steps of at most 1/60 s. The player slows if sustained frame times exceed the cap. Position and velocity are separate from the animation rig. The rig receives actual distance travelled after collision resolution. `src/player.ts` builds tailored cross sections, hierarchical joints, a gait clock and a two-link solve per leg. The root is anchored to the walking surface.

`src/input.ts` maps keys, wheel, joystick, pinch and independent action touches into movement and actions. The joystick captures its own pointer. The collect button accepts a second pointer without waiting for a synthetic click. The movement vector is rotated through the negative camera yaw. Focus loss clears held input. Running is a hold on keyboard and a toggle with the stick.

## World contract

| Module | Responsibility |
| --- | --- |
| land | Authored path polylines and mathematical height, bank, river and slope queries |
| region | Seeded placement within the designed landscape, resource and cairn sites, deliberate clearances |
| terrain | Ground mesh tiles, a shared continuous painted material, small repeating brush strokes, baked contact shadows |
| trees and flora | Species meshes, painted botanical atlas, spatial instance groups, batched ground cover, timber and leaf motion |
| rocks and water | Ring lofts, fracture, weathering, current, plunge jets, foam and spray |
| cabin | Timber construction, masonry, fittings, hearth, bridge, tied wood, trail timbers and cloth |
| world and air | Scene assembly, shadows, time-of-day blending, pollen, edge shading and selective occlusion |
| travel | Water, slope, structure, rail, stone, trunk and fallen timber collision plus debug geometry |

The scene is a Y-up metre space. X increases east, Z south. Placement reads the same analytic height field that drives travel. The mesh approximates it with triangles. `floor` substitutes the bridge deck. `navigation` inflates boxes, circles and stone ellipses for a 24 cm player radius and tries sliding along one axis on impact. Small ground detail is walkable. Decorative stair timbers are embedded in the slope. A collision check uses the continuous slope beneath them.

## View and lighting

The orthographic camera has fixed 24° yaw and exponential tracking, a small velocity lead and a baseline 40° downward pitch. It looks more steeply into the switchback. A line of height samples toward the eye increases pitch where a foreground rise threatens to cover the traveller. The view eases wider and shallower near the overlook to frame the cabin and river. Free inspection stores position, zoom and pitch in three session-only slots. The camera reset returns to follow mode.

A hemisphere light and a warm directional source blend toward a cooler sky and faint sunset. The shadow camera snaps to texel boundaries. Low reuses its light map over short moves and retains a contact shadow under the player. The building and geology use a screen-space cutaway only where the surface is closer than the player. Tree leaves use alpha coverage and the same principle with a wider soft edge. Do not apply this shader to the ground. A sightline through the ground exposes the clear colour.

The artwork uses sRGB source colours and linear lighting. Shared materials and shader extensions rely on Three r180 chunk names. A dependency update should include browser shader compilation, a comparison of the botanical atlas and water, and a check of the shadow pass.

## Tools and tests

The ordinary URL runs requestAnimationFrame. Appending `?test` exposes `window.boreal` and leaves the clock under test control. The same input, world, collision, rig, shaders and objectives are used. `step(dt)` advances simulation and `draw()` renders a frame. `state()` returns objective and position data. Tests use readback to reject blank output. The route test holds real game key codes against short targets on the authored centreline, checking every pickup and both legs of the trip. It establishes traversability. First-time wayfinding still needs human testing.

`tests/mobile.mjs` sends multitouch through the Chromium protocol. `tests/motion.mjs` samples advancing frames with synchronous pixel readback. `tests/gallery.mjs` captures unmodified browser output. The developer panel in ordinary play includes landmark travel, collision and performance views, light, bookmarks, camera and objective reset. Rendering statistics come from the Three renderer's main pass and exclude the extra shadow draw cost.
