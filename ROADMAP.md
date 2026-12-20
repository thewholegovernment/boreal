# Milestone review

## Playable now

One hand-shaped region joins the homestead, mixed woods, stream, pool, falls, bridge, climbing trail and overlook. The traveller can walk, run, gather three bundles of fallen wood and make the round trip to the lookout. There are alternate routes and more bundles than required. Completion leaves the scene open for exploration. The cabin is exterior only.

The strongest composition is [the clearing at dusk](docs/screens/dusk.png). Window light and fire form a pair of warm anchors around the figure. The traveller’s pale sleeves still read against the ground. In the [lookout view](docs/screens/lookout.png), the same cabin, fire and bridge establish how far the traveller has climbed. The [forest](docs/screens/woodland.png) gets its depth from overlapping sprays of leaves and needles, varied heights and a darker floor under the trees. The local foliage cutaway preserves a small walking corridor through that density.

## Visual review and changes

Early camera tests compared a 35° view from the opposite side of the cabin, a 43° oblique view and a steep 52° view. The first crowded the door with trees, the last flattened the façade. The default settles near 40°. The actual clearance from roofs, trees and hills matters more than one pitch everywhere. Iteration on the scene included the following passes after the initial playthrough.

1. Added fine ground grain, path-edge stone clusters, more contrast in wooded routes, aligned wood bundles with slopes and added local contact shade. Stabilized sunlight in shadow texel space. Added directional edge light and floating pollen.
2. Removed a terrain cutaway that opened pale holes beneath the player. Regraded the ascent and screened crown heights against the climbing route. Moved the waterfall landing, reduced sightline obstructions at the bridge and opened the overlook toward the cabin. Replayed the route and tested simultaneous touch input.
3. Reintroduced selected windbreaks above the now open trail, embedded shallow timber risers, added red cloth to the cairns, strengthened vegetation at the water and adjusted camera framing around the homestead and escarpment. Inspected the final gallery at normal zoom.

## What the tests establish

- Strict TypeScript, production bundling, local Chromium readback, simulated keyboard travel, collection and return, and a deployed-page check through GitHub Actions. Objective tests drive roughly 1,200 simulation steps, with the route selected in advance. They cannot measure a first-time player's sense of direction.
- Chromium touch emulation at 844 × 390 CSS pixels checked running, independent action and joystick touches, pinch zoom, clean mode, restoration, the developer reset and entering fullscreen. The gallery also includes a device scale factor 2 landscape capture. Physical phones were unavailable.
- Early Balanced measurements from eight advancing frames at 844 × 390 CSS pixels in software Chromium with SwiftShader recorded 149–155 main-pass draws and about 320–333 thousand main-pass triangles. Each draw plus a synchronous pixel readback took 2.09–2.54 seconds on this shared cloud CPU. This was a slow software inspection run before the final tree batching and trail changes. It is unsuitable for judging real-time hardware performance. No GPU or phone frame rate is established. Use the performance display on target hardware and compare identical viewpoints.

## Remaining limitations and priorities

1. Benchmark startup time, peak memory, frame times, battery and thermal behaviour on recent Android, iOS and desktop GPUs. Asset painting and mesh construction happen on the main thread. Consider preprocessing the terrain material or moving construction to workers after profiling. Low trades detail and dynamic shadows for cost.
2. Observe first-time players on both routes. Strong foreground cuts can still show stippled edges. Distant ledges sometimes project close to the bridge. At dusk, dark patches and the small bindings can hide a bundle at wide zoom. A steep southern climb can appear shorter than it is. Check the player against obstructions away from the marked routes.
3. Check rapid direction changes and foot placement across irregular rock margins. Very tight pivots can slip, and knees may overlap the coat briefly. Terrain, stepping timbers and elliptical colliders approximate some irregular edges. The river uses painted currents and analytic wakes. It has no dynamic reflections or fluid simulation.
4. Test landscape orientation lock, Safari's fullscreen fallback, safe areas, page resizing, simultaneous touches and PNG handling on real devices. Watch for accidental browser gestures. Preserve browser play without fullscreen.
5. Ask whether the route encourages a second walk and whether dusk makes returning rewarding. Future expedition planning, seasons or shelter interactions are possibilities. The time period, story, expanded regions and survival systems remain undecided.
