# Boreal art direction

The cabin should feel small in the woods and generous when you come home. A pair of amber windows, smoke above the shingles and the gap between two trees can make that return legible from a distance. Give each place a few such identifying features. Leave room for the player to notice them.

The fictional northern frontier draws on eighteenth-century North American materials and woodland traditions. Use the cut of a shirt, split timber, hand tools and the snowshoes by the cabin to establish time and place. Leave specific historical events and story open. Build all visual assets in code, including the brush marks on the foliage, grain on the shingles and patterns on the stream.

## After the weather turns

Compare [the same path on two visits](docs/changing-wilderness). Damp ruts follow the worn tread, catching a little sky. Keep the reed line as dark as the bank. Reserve pale exposed wood for a few loose sticks and the freshly cut side of a stump. Put the new shoot beside the cut so its growth leaves the rings visible. Wind carries small sprays in loose groups with space between them. Keep the camera and occlusion thresholds unchanged.

## Life at the edge of the frame

Let movement draw the eye briefly. A red squirrel can be lost among the boughs, and a bird can be heard before it is seen. Keep the gap between incidents. Use existing paths and open water to stage encounters. Never add fades or markers for animals.

Keep cuttable deadwood, bare winter branches, signs, stores, low stones and forage solid. An occasional crossing of the silhouette by a branch is acceptable. Reserve a close, tall opening for substantial foliage or architecture directly in front of the player. Compare [the same viewpoints across seasons](docs/living-wilderness).

## Reading the crossing

Use the low red stripe on each water gauge as a working mark. The pale scores above it stay visible even in a flood. Exposed gravel, white seams around the stones and the muted trail should guide a crossing without a permanent marker. Reserve ochre for the longer trail between regions and keep the old red cairns on the lookout climb. Frame the lean-to with the warm pool around the fire and the much dimmer lantern at the eave. The bedroll stays readable through the roof cutaway. Check [both river states and the winter shelter](docs/crossing) at gameplay zoom.

Use the three staggered granite spires to identify the ridge, pale bark and low grass for the vale, and isolated fireweed against charcoal ground at the Old Burn. Give the ruined post and the burnt sill different silhouettes. Only the post still offers a roof. Trees stand tallest behind the path. Keep low crowns between the camera and a bend, a pitch, a feeding animal or a fishing float. Walk the line before adding any cutaway. Compare the [river views](docs/river-country) across seasons.

## Reading a long journey

The [High Water studies](docs/high-water/research.md) favour a sequence of nearby clues. Let the shore vanish behind a spur and reappear from higher ground. On the Granite stair, show the upper tread, exposed face and lower traverse together. Test the climb in both directions, particularly where the camera faces uphill. Leave quiet stretches between discoveries. A change in the sound of water can announce Slate Falls before the first glimpse of spray.

At Alderwick, split rails and worked soil precede the farm. Keep the lane centre quiet and put stacked boards, barrels and carts along its edges. A crescent over a red porch identifies the Moon Tavern. Keep the stove, candle and people’s faces legible after dark. Use a horseshoe at the smithy and striped canvas at the fur stall. A brass price and an inked quantity belong at the counter. Keep coin off the walking HUD. A strapped bale on green identifies the store. Check that both doors read in portrait and that a traveller can see the route back to the green after the cutaway closes. Preserve the distinction between the working waterfront and the weathered ruins at Wintering Post.

Use aprons, headwear, sleeve colour and gait to make [neighbours](docs/inhabitants) recognizable before a greeting. Keep the woodsman’s ivory shirt and rust waistcoat distinct. Dress for cold outdoors. Watch hand contact on the first stroke after a pause and keep the work visible from both ends of the lane. Frame it with existing foliage and gaps. Let the lane empty with a squall and draw the eye back to light at the inn.

In [conversation](docs/conversations), let the village remain in frame. Place the speaker’s likeness beside their name and cut it from the same coat, hair and hat colours as the figure. Keep turns brief enough to read on a short screen. A gold follow-up takes the place of the question it belongs to. No overhead text or permanent markers.

## Composing a playable view

Use a fixed orthographic view from the southeast, roughly 40° below horizontal and 24° east of south. A vertical span near 15 metres gives room for the next bend while keeping hands, boots and shoulder movement visible. Shallower views let tall crowns cover too much trail. Steeper views flatten the cabin façade and foreshorten the figure. Judge new assets at gameplay zoom before inspecting them up close.

In the starting view, the cabin anchors the upper left. The fire and bench sit to the lower right. A patch of worn ground connects them, leaving the figure silhouetted against a quiet midtone. The triangle works because the three subjects have different sizes, values and shapes. Keep the exits visible around them.

Build subsequent views in this order.

1. Find the player. The dark head, light sleeves and rust vest should separate at a glance in sun and shade.
2. Trace the walkable ground to the next decision. Show where it narrows, climbs, meets a wall or changes to planks. Keep a landing visible at both ends of a crossing.
3. Check that a useful object can be recognized before its prompt appears. Reserve pale split ends and paired yellow bindings for collectible wood. Leave loose twigs and fallen trunks irregular and dark.
4. Look back along the route. A patch of gold canopy, a rock shoulder or a glimpse of water can cue a turn on the return trip. At the lookout, leave a gap that reveals the drop to the valley.
5. Add detail in groups around these shapes. Avoid permanent markers and bright outlines. If navigation needs explanation, revise the view first.

## Colour and light

The arrival view is a clear late-summer afternoon. Cool firs hold the composition together, with warmer pine, pale birch and occasional amber aspen. Concentrate the brightest warm colours in small areas. These sRGB values are useful starting tints before texture variation, seasonal changes and lighting.

| Material | Reference | Role in the view |
| --- | --- | --- |
| Fir and pine | `#498672`, `#839b62` | Deep blue-green recesses and softer olive shoulders |
| Birch and aspen leaves | `#b7c454`, `#eaaa3d` | Light-catching edges and distinctive groups at bends |
| Meadow and dry earth | `#929446`, `#ba905d` | Broad, low-contrast areas around the figure |
| Cedar shingles | `#694232` to `#83503b` | A warm roof mass broken by seams, age and moss |
| Waistcoat and linen | `#c44b1c`, `#ffebbf` | A small, high-contrast silhouette in motion |
| Leather and trousers | `#542d20`, `#394143` | Dark accents that separate the limbs from the trail |

Follow the sun from east to west. Let the long shadows at dawn shorten and swing across the trail before dusk. Keep cool skylight in the hollows. Broken shadows should reveal the grade while the trail remains traceable. Keep contact darkening under trunks, stones, feet and the cabin even when dynamic shadows are reduced.

At dusk, cool the ambient light and soften the sun. Bring out the window panes and the pool of flickering light around the fire. Retain separation between mud, rock and tree trunks. Reserve atmospheric haze for distance, especially the valley seen from above. The near bank and the player's face still need local contrast.

## Seasons and weather

| Season | What to emphasize | Readability check |
| --- | --- | --- |
| Spring | Retreating snow, wet stone, pale new leaves and fresh moss | Damp earth should still show the tread and bank edges. |
| Summer | Deep green stands broken by small sunlit openings | Trace the next turn beneath the full canopy. |
| Autumn | Uneven yellow, ochre and rust among the birches and aspens, then litter and bare limbs | Keep the red cairn cloth and the traveller distinct from falling leaves. |
| Winter | Dark evergreen interiors beneath snow, bare branches and broken blue ice | Keep the traveller visible against bright ground and make bridge rails easy to follow. |

Night should leave enough cool light to pick out trunks and steps beyond the fire. Give rain a direction and allow wet surfaces to catch the sky. Let fog shorten sightlines gradually. Preserve nearby silhouettes under the densest weather, especially with touch controls on screen. Use the same wind direction in cloth, grass, crowns and precipitation.

## Forest density and sightlines

Design the forest in depth. First place the tall trunks that frame a turn or opening. Lay a second line of overlapping crowns behind them and vary the distance to the next stand. Alternate long views beneath high pine branches with shorter views between low fir skirts. Place the occasional pale trunk or bare snag where it can be remembered from both directions.

- Vary the spread, height, lean and age of a stand. Most mature trees reach 9–15 metres. Reserve the tallest 16–22 metre trunks for occasional veterans, especially in the old pines. Break their rhythm with 2–5 metre saplings and gaps where light can reach the floor.
- Give each species a distinct outline. Use staggered, curved sprays for evergreens and overlapping leaf clusters for broadleaf crowns. Keep a few branch gaps and an uneven outer edge. Stagger heights and azimuths so the camera never sees a wheel of branches.
- Let the floor change under the canopy. Use darker needle litter, leaves and soft contact shadows under trunks. Put grasses and flowers in sunny pockets, ferns by damp edges and moss on sheltered stone. Preserve bare tread through these groups.
- Check the sightline from the camera through the figure to the next few steps. A tree can stand well clear of a route and still project over it. Shift a foreground trunk along the edge, raise its lowest branch or narrow its crown before thinning the stand.
- Use the selective foreground cutaway in `src/trees.ts` as a final safeguard. Keep the background canopy solid. Inspect the approach, overlap and exit in motion. A wall of stippling over the bridge or a sudden clearing around the player calls for a placement change.

## A clear view into camp

Keep the fire, bedding and working hands visible with solid materials. Build the slope of a shelter away from the camera, with the high rail over its open side. Frame pitches with young growth, leaving full-height timber behind. Check both the preview and the sleeping pose. If a crown only clears when the traveller approaches, adjust placement or the near edge of the grove. Reserve fading for actual obstructions. See [the matched walking views](docs/camping#sightlines).

## Surface language

Give each surface a broad silhouette, a middle scale of brushwork or construction and restrained fine marks. Preserve broad shapes on lower quality presets. Keep natural surfaces predominantly matte. Use sRGB for painted colour maps and let the renderer handle light in linear space.

**Ground and stone.** Blend the colour of the trail into the surrounding soil with uneven margins. Weather the middle of a path less than its edges so it remains continuous on a small screen. Group fractured stone by bedding direction. Set the bases into the slope, scatter a few smaller pieces at the foot and carry lichen across facets. A high, steep face should correspond to an actual barrier. Keep visual gaps consistent with collision.

**Water.** Read depth from the bank inward. Move from damp brown gravel through transparent green shallows into deeper teal. Use current streaks along the channel, small ripples around exposed stones and a broken white edge at the falls. Leave large calm areas on the pool and mere. Use pale shallows for tributary fords. The plank bridge remains the main crossing even when the water freezes. Preserve a visible contrast between ice and walkable ground.

**Timber and shelter.** Give logs exposed end grain, overlapping joints and a grounded stone course. Break up roof edges with individual shakes. Keep the door and window proportions tied to the figure. Group objects by use, such as the axe with the chopping block and the bench by the fire. Use the same timber and textile palette in the cabin cutaway. The hearth and daylight through the windows should tell the player when to seek warmth.

## The traveller

Aim for about 1.85 metres in boots and a little over five head heights including hair. The broad linen sleeves carry more visual weight than the face from above. Keep the hands separate from the torso and use a diagonal strap, satchel and tied hair to make the back view distinctive. Use practical cloth, leather and a little brass. Avoid uniforms, national insignia and exaggerated accessories.

The sections in `src/player.ts` taper and shift to form clothing, folds and hair. Check the silhouette from front, side and back after changing a section. The shoulder should counter the advancing thigh. A planted boot should hold its position through the weight transfer, including on a grade. Test the transition into a run and the turn back downhill. Keep secondary motion in the satchel and hair smaller than movement in the limbs.

## Visual review

Capture the running game without external image enhancement. Compare the same view after each substantial revision. Include the cabin through a day and night, deep shade, a forest edge, both bridge approaches, waterfall, steep trail and lookout. Compare the fen, burn scar and birch hollow across seasons. Repeat on a phone-sized landscape viewport with controls visible. Check the following while moving.

- Can you recognize the figure at the edge of a shadow and predict where the next step will land?
- Can you identify a bundle and a crossing without the HUD?
- Do grass, leaves, water and smoke move at different rates without shimmering or distracting from the route?
- Does the return journey make sense from ground colour, canopy gaps and familiar landmarks?

If a smaller display loses a detail, simplify the shapes around it before increasing its saturation or size.

## Survival interface

[Review the interface at both sizes](docs/survival). The field dials, day arc and context prompts should leave the centre of the clearing open. Use a short verb with an appropriate tool silhouette. Show requirements only where they affect the choice. The journal uses one spread with a stitched leather edge, paper fibres, ink illustrations and an understated brass rule. Match the proportions, wrap colours and blade shapes of the in-world models when adding illustrations. Keep the vital readings and written advice in the journal.

Check each change at 667 × 375 with touch controls, then check it over snow, firelight and a dark forest. Use warm ivory for ordinary HUD marks and reserve amber and blue for deterioration. Preserve the contrast of the character's sleeves near the hearth. The exterior windows and the interior flame should help the player recognise a place worth returning to.

## Fishing

Look for a dark roll under the surface and a pair of broken rings. Leave gaps between rises. Save the amber response cue for the moment the cork dips. Hold the touch target steady through this change. Choose dry banks with a clear view past the player's hands to the float, including the back cast. Reject sites that rely on a tree fading away. [Review the fishing views](docs/fishing).

## Following sign

Keep the animal's silhouette against natural breaks in the forest. A head lift, a flash of white tail and the longer spacing of prints should tell the story of a disturbance. Let weather soften sign. Leave the trees and their occlusion rules alone. Show the wind while stalking, and use the direction of the print briefly after inspection. Reserve amber for the settled sight picture. [See the autumn and winter captures](docs/hunting).

## Checking the line

Use the paired prints and a landmark as clues to a run. Tie a short, faded red cloth to the deployed gear. Keep it small enough to reward remembering the site. Show a catch only on returning. At the cabin, turn the frame so that the woodsman's hands and the changing skin read together. A light fur edge above the collar should distinguish the lined coat. [Review the field and satchel views](docs/trapping).

## Food at home

Leave the bed and the hearth readable on either side of the larder. Hang a few pairs of fish, keep the work surface low and echo the amber crocks and blue cloth in the [winter journal](docs/provisions). Save the little clock mark for food that needs attention. Keep the drying rack low over the fire so the player’s hands remain visible.

## Winter wood runs

Keep the sharp pale splinters on a snapped spruce readable beside the darker bark. The scatter of limbs should distinguish a fresh fall from a neat log. Keep the familiar approach camera, modest snow on upper surfaces, and a clear working side. Avoid additional cutaways or permanent markers. See [the western pines and ridge](docs/firewood).

At Pine Bank, reserve the indigo of the keeper’s cap for small repeating accents on the way west. Keep the approach open at eye level. Let the counter, stacks of cloth and light in the windows identify the destination without a marker.

## Reading elevation in the survey

Show the difference between a tread, its upper wall and the drop below it in the same frame. Anchor the crest with split stone, broken bedding and occasional exposed steps. Let crowns in the hollow sit below the player's feet. The low ground loses contrast in haze. Steep faces keep less snow, so that this difference survives a blizzard.

Keep Boreal's normal angle and heading on open ground. Ease the view back at a drop and lift it only to clear intervening terrain. Plan the height of foreground crowns against the sightline to the trail before relying on local cutaways. Check [the same slope in autumn and winter](docs/survey) in both directions.

Use the [Granite Woods and Upper Ledge comparisons](docs/survey/relief) to check the boundary between trail and steep rock. Keep the uphill foot cool and shaded, the crown broken by dry turf, and the exposed face clear of shapes that suggest usable footholds. Check the same ground under snow with ordinary camera settings.

### Expedition

Use a single ochre streamer and a low stone ring for each stop. Keep the walking line open. The camp must read both as a cold, empty clearing and as a place occupied by a lit hearth, bedroll and fly. Keep brush out of the bedding. The trail notes use the existing paper fibres, satchel studies and ink silhouettes with a measured, hatched elevation profile. See [East Hollow at dusk and dawn](docs/expedition).

## Finding fallen game

Use [Birch Vale](docs/playtesting#birch-vale-recovery) to check canopy density at portrait scale. Keep isolated crowns solid outside the traveller's narrow sightline. Where many leafy crowns cover the walking surface, open them together with their upper twigs. Keep the bases of the trees and the forest shade. Only a nearby, recoverable animal can extend the opening toward quarry. Check the same stand in winter and retain bare branches.
