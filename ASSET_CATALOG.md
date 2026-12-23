# Boreal asset catalog

Boreal generates its meshes, textures and effects in the browser. High Water builds the portage on first entry, streams surrounding terrain and assembles Alderwick on approach. The TypeScript modules linked below are the source artwork. Run `npm run dev` to inspect changes. A page reload rebuilds the art without a separate export step.

## The Changing Wilderness

[Storm sprays](src/changing/stormArt.ts) use folded leaves, split branch tips and bark in one local batch. [Flood marks](src/changing/bankArt.ts) use the cabin joinery builder for stranded reeds, gauge debris and pale forked sticks. [Cut sites](src/changing/cutsArt.ts) add chips, moss cushions and young spruce to the harvest instances. [Wet ground](src/changing/ruts.ts) shares rain rings with open water. See the [return journey gallery](docs/changing-wilderness).

## The Living Wilderness

[Woodland rigs](src/living/woodsArt.ts) cover the red squirrel, pileated woodpecker, fox and crow. [Water rigs](src/living/waterModels.ts) cover the loon, drake, hen, beaver, trout and drifting wood. [Redtail](src/living/hawk.ts) paints the shadow of a soaring hawk and drapes it over a small terrain grid. [Voices](src/living/audioVoices.ts) contains the synthesis score and range of each of 21 sounds. See the [gameplay gallery](docs/living-wilderness).

## High Water

- [Signs](src/crossing/sign.ts) use split cedar, ochre cloth and cut pictograms. The westward tablet carries the cabin. The two-arm markers show the fork.
- [Water](src/crossing/water.ts) shares brush textures, ripples and timber construction with the home river. Scored posts on the gravel sill use the same flood height as movement.
- [Shelter](src/crossing/shelter.ts) includes a bark roof under poles, peg rail, lamp, wool bedroll and stone ring. The roof opens as the traveller steps beneath it. The fire uses the existing fuel-driven flame and smoke.
- [Landing](src/crossing/freight.ts) includes the upturned canoe, freight and two matching travel chests. Supplies are finite.
- [Forest](src/crossing/forest.ts), [understorey](src/crossing/brush.ts) and [earth](src/crossing/earth.ts) share seasonal materials with the home woods. See the [rendered gallery](docs/crossing).

- [Wintering post](src/crossing/winterPost.ts) uses a fieldstone stack, broken walls, snow-bearing rafters and a third travel chest. [Old Burn](src/crossing/ashes.ts) has a charred sill and a cold chimney.
- [Long Lake](src/crossing/net.ts) has a net on forked uprights and a woven creel. [Beaver flats](src/crossing/southern.ts) adds gnawed stumps, a lodge and a lashed timber crossing.
- [River sketch](src/ui/chart.ts) draws the banks, trail network, compass rose and landmark stamps on the field journal paper. See the [regional gallery](docs/river-country).

### Counters and equipment care

`high/villageMarket.ts` builds the common table and bar, wharf awning and pelt, and the shop marks with village timber, canvas and metal. The illustrated order book in `ui/market.ts` shares the resident cameos and satchel art. Its bowls, mugs, pallet and stove are original SVG. `survival/careMotion.ts` adapts the existing field equipment and workshop grips for unaided repairs.

### People of Alderwick

- [Costume cuts](src/folk/figureArt.ts), [articulated poses](src/folk/figure.ts) and [tools](src/folk/figureTools.ts) include aprons, wool wraps, straw hats, kerchiefs, a basket, a saw, a ledger, a cup, cloth and thread.
- [Worksites](src/folk/worksites.ts) include an anvil, trestles, a partly built gate, a splitting block, a turned furrow and a fish basket. [Work sounds](src/living/audioVoices.ts) use original synthesized strokes, rasp and loaded footsteps.
- [Daily walks](src/folk/roster.ts) and [gallery](docs/inhabitants) cover the working waterfront, farm and inn.
- [Portraits](src/folk/likeness.ts) use original SVG profiles, hatching and a [shared palette](src/folk/palette.ts) for 22 residents. Only the current speaker’s SVG enters the folio. See the [conversation gallery](docs/conversations).

### Outer basin and Alderwick

- [Ground and stands](src/high/tile.ts), [ledges](src/high/ledges.ts) and [brush](src/high/brush.ts) share the survey's seasonal materials. [Waterworks](src/high/waterworks.ts) supplies the cascade, broken stone and bridge timbers.
- [Frontier remains](src/high/relics.ts) include the burned skidway and broken cart, lakeside canoe and drying seine, Stonecroft ruins and a roofed bed at Mirror Ponds.
- [Joinery](src/high/villageLot.ts) batches barrels, crates, stacks, windows and lamps by parcel. [Houses](src/high/villageHouse.ts) use individual cedar shakes, patched roofs and stone flues. The two public interiors include wool pallets, a stove, a common table, shelves and a counter.
- [Waterfront and forge](src/high/villageTrade.ts) include two canoes, cargo, the rotating undershot wheel, sawn boards, a handcart and an anvil. [Plots](src/high/villageFields.ts) add split rails, crops, washing, graves and the well. The wheel slows with ice. The workshops, crops and stove are scenery.
- [Atlas artwork](src/ui/atlasInk.ts) draws regional sheets and a [street plan](src/ui/atlasLanes.ts) from shared geographic data. The [settlement study](docs/high-water/research-settlement.md) records the composition references.

## Placing assets

Coordinates are metres. Y is up and north is −Z. Use `ground(x, z)` for the earth surface and `floor(x, z)` for the player's footing, including the bridge deck. Angles in the asset generators are radians. Animation clocks use elapsed seconds unless marked `dt`, which is the duration of one frame.

- [land.ts](src/land.ts) defines terrain, river, tributaries, trail widths and landmark coordinates.
- [region.ts](src/region.ts) contains the core placement plan. `compose()` produces tree and rock records, round obstacles and the subset of rocks that disturb the current. `bundles` lists resource locations in XZ order.
- [wilderness.ts](src/wilderness.ts) extends those lists with outer stands and rock belts. Edit `wildPlaces` for inspection points. Keep their approaches clear.
- [world.ts](src/world.ts) passes elapsed seconds and a shared [Environment](src/environment.ts) to the renderers. Keep placement records available for contact shadows and collision checks.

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

Call the returned function with `(seconds, playerPosition, camera, environment)` after refreshing camera and light matrices. The renderer groups visible instances by species and shape, including additional shadow casters during the shadow pass. Wind bends the crowns. Deciduous trees change colour and lose leaves, while snow loads the exposed boughs. Inspect bare limbs as well as full crowns. The shader clears a narrow sightline to the traveller. Check the mask in motion and with antialiasing disabled.

## Forest floor

[flora.ts](src/flora.ts) exports `flora(scene, trees, obstacles, shade, stones)`. Pass the mutable circle list from `compose()` and the terrain's `shade` function. Update with `(seconds, quality, environment)`. Low quality hides secondary detail batches.

Inside the module, `paintGrove(brush, x, z, scale, plant)` places a plant on the ground. A scale near 1 fits the existing paths. `patches()` clusters plants according to shore distance, slope, trail edges and nearby trunks. Edit `border()` for deliberate accents around the cabin.

| Plant keys | Form and use |
| --- | --- |
| `grass`, `reed` | Tapered blades for dry verges and folded leaves with occasional seed heads for wet banks |
| `fern` | Arched fronds with paired leaflets beneath trees |
| `shrub`, `berry` | Low branching cover, with red fruit on the berry variant |
| `iris`, `gold`, `daisy` | Violet spires and yellow or cream flowers for small patches of light |

These plants are walkable. `protectedArea()` reserves space for the player, camp, fords and collectible wood. `hinterland()` handles the outer stands and fen. Growth types control the seasonal retreat of ferns and blooms, flattened grasses, snow cover and autumn litter. `leaves()` animates airborne leaves.

**Fallen trunks and stumps** use `deadfall()`. Entries are `[anchorX, anchorZ, bearing, length]` with bearing measured from +X toward +Z. Zero length gives a stump. The helper tries nearby positions, rejecting overlaps, steep ground and trail intrusions. Successful placements add circular obstacles along the timber. A rejected entry may produce no mesh. Keep the broken branches, lichen and shelf fungi to distinguish this timber from tied bundles.

## Earth and stone

[terrain.ts](src/terrain.ts) builds the tiled ground with `terrain(scene, trees, stones)`. Its canvas map blends grass, dark soil, worn paths, gravel, damp banks and exposed rock. Trail points use `[x, z, halfWidth]`. Edit the trail in `land.ts` to change the track and vegetation clearance. The returned `shade(x, z, radius)` paints permanent contact shadows during construction. Reserve this for fixed objects. Call `update(environment)` to vary frost, puddles, snow and seasonal ground colour.

[rocks.ts](src/rocks.ts) exports `rocks(scene, placements)`. A `Rock` uses `x, y, z` for the base, `rx, rz` for horizontal radii, `h` for height, `seed` for variation and optional `wet` for a rounder, darker finish. The skirt extends below the base. Small stones, split ledges and high cliffs share a generator. Dimensions control the profile and the number of fractured layers. The material projects grain, bedding, lichen and moss across the seams.

Call the returned function with `environment`. Snow settles on upward-facing shelves. Wet facets reflect sky light, spring greens the moss and shoreline rocks catch ice at their bases. The horizontal ellipse approximates the footprint. Check gaps between adjacent blocks with collision visualization enabled. Include exposed river rocks in `rocksInStream` to generate wakes.

## River, lake, tributaries and waterfall

[water.ts](src/water.ts) exports `water(scene, stones)`. Stone inputs need `x, z, rx, rz`. The main river runs toward +Z and follows `riverX(z)`, `riverWidth(z)` and `level(z)`. The mere and pool widen that channel. Tributaries flow toward +X along `brookZ` at `waterLevel`. Depth, shore distance and nearby stones shape colour, foam and ripples.

The waterfall combines overlapping jets, impact rings, airborne droplets and mist. Jet entries give the lateral centre and half-width as fractions of channel half-width, followed by downstream reach in metres. Move `lip`, `toe` and `impact` together with the single drop in `level()` and the surrounding bedrock. Update with `(seconds, environment)`. Rain rings and spring runoff change the surface. Ice grows inward from the banks, leaving the plunge pool open. Crossings stay fixed.

## Portable camping

[The field kit](src/survival/campModel.ts) combines a stitched fly on lashed poles, the existing wool bedding, a wrapped cache and a scaled stone fire ring. Keep the high opening toward the viewer. The same models supply the placement preview and settled camp. [Journal illustrations](src/ui/items.ts) show the folded fly and bound wool roll. [Gallery](docs/camping).

## Shelter, crossing and supplies

[cabin.ts](src/cabin.ts) builds static batches with the internal `Joinery` helper. `beam()` takes two endpoints, section width, section height and color. Optional arguments control side count, roll, end grain color and roughness. Four sides produce sawn stock. More sides produce hewn or round timber. Wood grain follows each piece. `rock()` makes the smaller masonry and fire ring stones.

| Entry point | Contents and use | Placement constraint |
| --- | --- | --- |
| `cabin(scene)` | Log walls, cedar shakes, stone chimney, glazed windows, door, lantern, steps, stacked firewood, chopping block with axe, bench and firepit | The exterior and yard occupy fixed positions on level ground. The returned `building` group covers the house. Yard props are separate. |
| `bridge(length, width)` | Plank deck, stringers, posts, rails, pegs and lashings | Centered along local X with the deck surface at Y = 0. Match the deck height, span and clear width in `land.ts`. |
| `firewood()` | Three split pieces with pale ends and paired gold bindings | Place the returned group at ground level. The objective uses the positions in `bundles`. Only tied bundles are collectible. |

The cabin returns obstacle rectangles with centres `x, z` and full dimensions `w, d`. The two dimensions in `cabinShadows` are radii for contact shading. If relocating the yard, update both sets, the central shadows in `terrain.ts` and the protected areas in `flora.ts`. The door stays closed. The cabin update takes `(seconds, environment)` and drives fire, sparks, smoke, windows, lantern light, eave drips and snow cover. The joinery masks control which surfaces catch rain and snow.

## Traveler

[player.ts](src/player.ts) exports `createPlayer(scene)`. Place `root` at the feet. The unrotated model faces +Z. Call `update(dt, vx, vz, floor)` with the actual horizontal velocity in metres per second and the same height function used for movement. Distance drives stride phase. Two jointed leg segments reach toward the ground beneath each boot. The torso, arms, tied hair and satchel follow turns, breathing and gait.

`Tailor.loft(dye, rings, folds, sides)` shapes the linen shirt, rust waistcoat, trousers, boots, face and hair. Each elliptical ring is `[height, xRadius, zRadius, zOffset, xOffset, brightness]`. The last three fields are optional. `band()` adds narrow details such as straps. Attach new pieces to the appropriate joint with `stitch()`. The rig animates rigid parts with overlapping cuffs and hems. Check joins at full stride and on slopes after changing proportions.

The [animation catalog](docs/animation/catalog.md) lists props by action, including period tools, clothing work, furniture, farm animals and field dressing models. [Equipment authoring](docs/animation#creating-compatible-equipment) explains grip and placement conventions. Build one model per tool, store the grips in local space and reuse it across poses. The demonstration assets stay in the on-demand lab bundle.

## Trail craft, light and weather

`waymarks(scene, sites, ground)` uses X, Z and scale from each cairn record. Keep the stake inside its stone footprint. Update the cloth with `(seconds, environment)` for wind and rain. `trailWork(scene, trail, ground)` embeds shallow split risers and pegs on ascending segments. Supply an uphill path. Keep risers shallow enough for the underlying terrain to remain the walking surface.

[lighting.ts](src/lighting.ts) sets sky, ground fill, sun, moon, fog and lightning. [air.ts](src/air.ts) adds drifting pollen and an edge wash. Its `cutaway` hook masks the cabin and rocks where they obscure the player.

[weather.ts](src/weather.ts) builds instanced rain, flakes, blowing powder, cold breath and fading boot impressions. Update with `(seconds, environment, playerRoot, camera, centre, quality)`. Tracks sample boot contact and local grade. Keep the rig's boot references intact. Compare the same position and zoom with the inspection presets in [presets.ts](src/presets.ts). Check moving effects at phone size as well as desktop size.

In survival mode the tied bundles are hidden. `harvestModels.ts` builds instanced dead timber, damaged trunks, wood pieces and forage. `cabin.ts` switches the eaves pile, flames, embers and smoke to live sources. `interior.ts` batches original room furnishings and shares bed linen and cookware with the character studies. The rack, shelf and outdoor pile show up to 20, 6 and 36 items respectively.

## Field journal and HUD

The [item plates](src/ui/items.ts), [woodsman portrait](src/ui/portrait.ts), [icons](src/ui/icons.ts) and [daylight arc](src/ui/hud.ts) are original inline SVG. The paper grain in [book.ts](src/ui/book.ts) is a small seeded canvas texture shared across journal views. Reuse the mountain emblem in the title. The [survival gallery](docs/survival) is for review and never ships in the game bundle.

## Fishing and preservation

[The live tackle](src/survival/angling.ts) adapts the studio willow rod, cork, line, fish, knife and board. The travelling rod has its line tied down. A whole trout turns on a roasting spit. [The smoking rack](src/survival/smoker.ts) uses forked sticks, bark rails and rawhide turns. It displays strips of venison or split fillets under a wind-driven plume. The rack is assembled only during outdoor smoking. The journal includes original ink studies of the rod and four stages of the catch.

## Game and sign

[beasts.ts](src/survival/beasts.ts) builds the living buck, doe and snowshoe hare. Each uses weighted sections, independently posed ears, a distance-driven gait and a seasonal coat. [signs.ts](src/survival/signs.ts) adds cloven hoofprints, four-print bounds and the handoff to the existing animal study, with an antler rack for bucks and a pale winter hare. [huntMotion.ts](src/survival/huntMotion.ts) adapts the original flintlock, ramrod, firing effects and hunting knife. The journal includes hand-drawn studies of the gun, powder and ball, deer hide, hare pelt and both stages of hare meat.

## The trapline

[lineMotion.ts](src/survival/lineMotion.ts) adapts the studio's cord, brush, wooden case, hinged lid, berries and hare. [lineArt.ts](src/survival/lineArt.ts) pools the deployed gear and hands it to the actor during work. [hideArt.ts](src/survival/hideArt.ts) builds the lashed frame, drying skins and collar. [hideMotion.ts](src/survival/hideMotion.ts) supplies the working beam, scraper, smudge pot and sewing motions. The [journal](src/ui/trapbook.ts) uses original ink plates from [items.ts](src/ui/items.ts).

## Winter provisions

- `src/survival/larderArt.ts` builds the cabin shelves, ties, jars, basket and hanging provisions. Stock changes fill a shared mesh. `src/ui/items.ts` draws the matching journal study, berries, dried mushrooms and smoked hare.
- `src/survival/smoker.ts` stages meat, fish and two shallow drying trays at outdoor fires. `src/survival/morsels.ts` supplies the portions held for eating. See [the gallery](docs/provisions).

## Fallen timber

`src/survival/harvestModels.ts` builds the irregular spruce section and tangled brush as instanced meshes. A trimmed fall uses the existing shoulder log. The brush shares the reach of the original stick pickup. `woodpileStudy` in `src/ui/items.ts` draws the changing reserve in the [winter journal](docs/firewood).

Pine Bank uses original Joinery beams for striped cloth signs, log walls, plank roof, chimney, stock and counter. The keeper uses a separate instance of the woodsman rig with a knitted cap. Freight and chest meshes come from the river country.

## Terrain survey

The [survey](docs/survey) assembles the existing fir, pine, aspen, birch and snag specimens into streamed stands. `src/survey/tile.ts` builds the escarpment fins, broken slate, talus, shingle and brush using the shared rock and plant generators. `paint.ts` combines stone grain and brush marks in world space to reveal the bedding, trail and snow line. The small ochre flag and stone stack in `markers.ts` use Joinery. These additions require no image or model downloads.

The survey's exposed stone, scree and rim grass reuse the existing rock and brush generators. `src/survey/ledges.ts` fits the bases of tall formations and places fragments according to the shape of the slope. [Portrait comparisons](docs/survey/relief) cover both a low bank and a high shelf.

### Overnight trail

`src/survey/outfit.ts` uses one reusable camp model, a blazed post, fallen sticks, the existing fur collar and a tied roll carried across the shoulders. The roll leaves the traveller when the bedding goes down. A cache uses the oilcloth parcel from `survival/campModel.ts`. The planner and trail notes reuse the illustrated stock in `ui/items.ts`.
