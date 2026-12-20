# Boreal asset catalog

Boreal generates its meshes, textures and effects in the browser at startup. The TypeScript modules linked below are the source artwork. Run `npm run dev` to inspect changes. A page reload rebuilds the art without a separate export step.

## Placing assets

Coordinates are metres. Y is up and north is −Z. Use `ground(x, z)` for the earth surface and `floor(x, z)` for the player's footing, including the bridge deck. Angles in the asset generators are radians. Animation clocks use elapsed seconds unless marked `dt`, which is the duration of one frame.

- [land.ts](src/land.ts) defines the terrain, river, trail widths and landmark coordinates.
- [region.ts](src/region.ts) contains the placement plan. `compose()` produces tree and rock records, round obstacles and the subset of rocks that disturb the current. `bundles` lists resource locations in XZ order.
- [world.ts](src/world.ts) assembles the scene and connects each animated asset to the shared clock. Keep the placement records available for contact shading and collision checks. Moving a rendered mesh alone can leave both behind.

## Trees

[trees.ts](src/trees.ts) exports `forest(scene, trees)`. Each `Tree` has `x, y, z` at the trunk base, a `kind`, nominal `height` and integer `seed`. The placement helper in `compose()` sinks the roots slightly below ground and adds a trunk collider. Use that helper to place a tree on a route.

| Kind | Silhouette | Useful placement |
| --- | --- | --- |
| `pine` | High olive crown with long, spreading boughs and warm bark | Trail edges where the player needs a view under the canopy |
| `fir` | Low, blue-green branches tapering to a narrow spire | Back rows and dense stands around openings |
| `birch` | Light bark with horizontal marks and a yellow-green crown | Bright breaks in dark woods and river margins |
| `aspen` | Forked limbs and broad crowns of gold leaves | Small, recognizable groups at bends and openings |
| `snag` | Weathered bare trunk with broken limbs | Occasional dead standing timber |

Saplings use shorter specimens of the same species. A 10 m reference mesh scales with height. The seed varies trunk rotation, crown spread and tint. Each spatial batch shares a species mesh drawn from a small set of variants. For a new silhouette, edit `specimen()`. For different needle sprays, leaf clusters or bark strokes, edit the six painted tiles in `botanicalAtlas()`.

Call the returned function with `(seconds, playerPosition, camera)` after refreshing the camera matrices. Wind bends the crowns. The shader clears a narrow line of sight through foliage between the camera and the player's torso. Check a new species in motion and with antialiasing disabled, where the mask uses screen dithering.

## Forest floor

[flora.ts](src/flora.ts) exports `flora(scene, trees, obstacles, shade, stones)`. Pass the mutable circle list from `compose()` and the contact shadow painter returned by `terrain()`. The returned function takes `(seconds, quality)`. Low quality hides the secondary detail batches.

Inside the module, `paintGrove(brush, x, z, scale, plant)` places a plant on the ground. A scale near 1 fits the existing paths. `patches()` clusters plants according to shore distance, slope, trail edges and nearby trunks. Edit `border()` for deliberate accents around the cabin.

| Plant keys | Form and use |
| --- | --- |
| `grass`, `reed` | Tapered blades for dry verges and folded leaves with occasional seed heads for wet banks |
| `fern` | Arched fronds with paired leaflets beneath trees |
| `shrub`, `berry` | Low branching cover, with red fruit on the berry variant |
| `iris`, `gold`, `daisy` | Violet spires and yellow or cream flowers for small patches of light |

These plants are decorative and walkable. `protectedArea()` reserves space for the player, camp and collectible wood. Loose leaf litter sits beneath trees, while `leaves()` animates a separate set of tumbling leaves.

**Fallen trunks and stumps** use `deadfall()`. Entries are `[anchorX, anchorZ, bearing, length]` with bearing measured from +X toward +Z. Zero length gives a stump. The helper tries nearby positions, rejecting overlaps, steep ground and trail intrusions. Successful placements add circular obstacles along the timber. A rejected entry may produce no mesh. Keep the broken branches, lichen and shelf fungi to distinguish this timber from tied bundles.

## Earth and stone

[terrain.ts](src/terrain.ts) builds the tiled ground mesh with `terrain(scene, trees, stones)`. Its canvas map blends grass, dark forest soil, worn paths, gravel, damp banks and exposed rock. Trail points use `[x, z, halfWidth]`. Edit the trail in `land.ts` to change both the painted track and the vegetation clearance. The returned `shade(x, z, radius)` paints permanent contact shadows during construction. Reserve this for fixed objects.

[rocks.ts](src/rocks.ts) exports `rocks(scene, placements)`. A `Rock` uses `x, y, z` for the base, `rx, rz` for horizontal radii, `h` for height, `seed` for variation and optional `wet` for a rounder, darker finish. The skirt extends below the base. Small stones, split ledges and high cliffs share a generator. Dimensions control the profile and the number of fractured layers. The material projects grain, bedding, lichen and moss across the seams.

The horizontal ellipse approximates the footprint. Check gaps between adjacent blocks with collision visualization enabled. Include exposed river rocks in `rocksInStream` to generate wakes.

## Stream, pool and waterfall

[water.ts](src/water.ts) exports `water(scene, stones)`. The stone inputs need `x, z, rx, rz`. The surface follows `riverX(z)`, the half-width `riverWidth(z)` and `level(z)`. The pool is a widening of this channel. Depth, distance to shore and nearby stones shape color, foam and ripples. Flow travels toward +Z. Sky highlights are painted in the shader.

The waterfall combines overlapping jets, impact rings, airborne droplets and mist. Jet entries give the lateral center and half-width as fractions of channel half-width, followed by downstream reach in metres. The current setup supports one drop. Move `lip`, `toe` and `impact` together with the drop in `level()` and the surrounding bedrock. Call the returned function with `(seconds, dusk)`.

## Shelter, crossing and supplies

[cabin.ts](src/cabin.ts) builds static batches with the internal `Joinery` helper. `beam()` takes two endpoints, section width, section height and color. Optional arguments control side count, roll, end grain color and roughness. Four sides produce sawn stock. More sides produce hewn or round timber. Wood grain follows each piece. `rock()` makes the smaller masonry and fire ring stones.

| Entry point | Contents and use | Placement constraint |
| --- | --- | --- |
| `cabin(scene)` | Log walls, cedar shakes, stone chimney, glazed windows, door, lantern, steps, stacked firewood, chopping block with axe, bench and firepit | The exterior and yard occupy fixed positions on level ground. The returned `building` group covers the house. Yard props are separate. |
| `bridge(length, width)` | Plank deck, stringers, posts, rails, pegs and lashings | Centered along local X with the deck surface at Y = 0. Match the deck height, span and clear width in `land.ts`. |
| `firewood()` | Three split pieces with pale ends and paired gold bindings | Place the returned group at ground level. The objective uses the positions in `bundles`. Only tied bundles are collectible. |

The cabin returns obstacle rectangles with centers `x, z` and full dimensions `w, d`. In contrast, the two dimensions in `cabinShadows` are radii for contact shading. If relocating the yard, update both sets, the central shadows in `terrain.ts` and the protected areas in `flora.ts`. The door stays closed. The cabin update takes `(seconds, dusk)` and drives curling flames, sparks, firelight, smoke, window color and lantern light.

## Traveler

[player.ts](src/player.ts) exports `createPlayer(scene)`. Place `root` at the feet. The unrotated model faces +Z. Call `update(dt, vx, vz, floor)` with the actual horizontal velocity in metres per second and the same height function used for movement. Distance drives stride phase. Two jointed leg segments reach toward the ground beneath each boot. The torso, arms, tied hair and satchel follow turns, breathing and gait.

`Tailor.loft(dye, rings, folds, sides)` shapes the linen shirt, rust waistcoat, trousers, boots, face and hair. Each elliptical ring is `[height, xRadius, zRadius, zOffset, xOffset, brightness]`. The last three fields are optional. `band()` adds narrow details such as straps. Attach new pieces to the appropriate joint with `stitch()`. The rig animates rigid parts with overlapping cuffs and hems. Check joins at full stride and on slopes after changing proportions.

## Lighting checks

The shared `dusk` blend runs from 0 for afternoon to 1 for dusk. [world.ts](src/world.ts) coordinates sunlight, sky and ground fill, haze and local effects. Inspect new assets at both endpoints. Check the cabin threshold, a stand of firs and the bridge from normal play distance to judge visibility against ground, shadow and moving water.

## Trail craft and air

`waymarks(scene, sites, ground)` uses cairn records in region.ts. Each contains X, Z and scale. The timber carries a narrow cloth strip deformed along its length using elapsed time. Place it in the same footprint as its stone base. `trailWork(scene, trail, ground)` embeds shallow split risers and pegs on ascending segments. Its input path must run uphill. The timbers use the cabin's grain and joinery. Keep risers shallow enough for the underlying terrain to remain the walking surface.

`air(scene)` in air.ts adds a small field of drifting pollen and a translucent screen wash. The falloff keeps the edges slightly cooler while grazing light enters from above left. `cutaway` extends cabin and stone materials with a view-space mask only in front of the player.
