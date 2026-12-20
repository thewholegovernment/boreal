# Boreal animation playground

[Blade grips and matched comparisons](grips/) · [Hatchet playback at two speeds](grips/trim.gif)

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [All motions and cues](catalog.md) · [Contact sheets](gallery) · [Authoring](#adding-a-motion) · [Measurements](#measured-results)

![Revised hatchet swing from opposite sides](grips/trim.gif)

Open **Menu → Developer → Animation playground**. On a keyboard the backtick opens Developer directly. The left drawer groups motions and filters names and IDs. The right drawer controls camera, equipment, blending and joint visualization. In landscape on smaller screens use the library and sliders icons in the top bar.

- To watch a sequence, filter the library and press **▶ Play** beside the category selector. Search **rifle** for all 14 flintlock motions. Every specific item in **Equipment** has a matching Play button. The library category menu also lists equipment groups so you can review the matches before starting. Playback uses automatic equipment and runs each match once in library order. The heading shows progress. Choose an individual clip to leave the sequence.
- Drag the stage to orbit, pinch or scroll to zoom. **Gameplay** restores ordinary camera scale and pitch. **Close-up** restores the inspection framing.
- Switch between the lit **Studio** and the **Woodland** at your current location. Find level, open ground when assessing a furniture pose. Hills can raise the woodland camera for visibility.
- Press Space to pause or play. Drag the playhead or step with the arrow buttons in 1/30 second increments. Change speed and loop independently. Select another clip with blending enabled to study transitions.
- **Auto** shows the equipment authored for a clip. Other choices test fit and clearance. The eye icon hides the interface and tapping the image brings it back.
- **Exit** restores the previous game. Time, position, weather, camera and objectives stay in place. Props have no effect on the playable scene.

![Desktop studio and library](gallery/studio.png)

![Landscape touch controls paused at the impact cue](gallery/mobile.png)

## Foundation

The laboratory loads on demand. A second instance of the same tailored rig keeps the live traveller untouched. In the game, the original distance-driven gait and terrain sampling still own the body. The laboratory samples repeatable in-place strides without advancing the character through the world.

`src/animation/base.ts` defines the starting postures and gaits. `director.ts` advances a normalized clip clock, blends poses and dispatches cues. `motion.ts` transforms tool-space grips into root-space hand targets. `rig.ts` solves both elbows and knees analytically with fixed segment lengths and bounded shoulder reach. `attachment.ts` places models from the same tool transforms. Props are built on first use and the stage releases its GPU resources on exit.

![Load, stalking and rising studies](gallery/laden-stalk-rise-lie-rise-bench-01.png)

## A first integration

See the [searchable clip IDs and event times](catalog.md). The sole input to an authored pose is a normalized phase plus an optional request. The director takes elapsed **seconds**. An owner can create one director per actor, cache the list of eligible activities, and advance only active actors.

```ts
import { Director, sample } from './director'
import { clips, models } from './catalog'
import { align, attachments } from './attachment'
import { solve } from './rig'
import type { Request } from './types'

// actor is the result of createPlayer. socket is a Group on the tree surface.
const player = new Director(clips)
const show = attachments(actor.root, models)
const request: Request = {
  action: 'chop', target: socket, position: [0, 0, 0], orientation: [0, 0, 0],
  workingHeight: 1.08, equipment: 'Auto', speed: 1, repetitions: 3,
  interruptWhen: () => leaving,
  onEvent(cue, cycle) { if (cue.name === 'wood-impact') announceImpact(cycle) },
  onComplete(reason) { announceEnd(reason) }
}
player.start(request, .22)
const contact = sample(player.clip, .578, request).target!
align(actor.root, request, contact)
function tick(seconds: number) {
  player.advance(seconds)
  const pose = player.read()
  solve(actor, pose)
  // The world owns the tree. Keep only the carried tool on this actor.
  pose.props = pose.props.filter(prop => prop.id === 'axe')
  show(pose)
}
```

- An interaction socket is a position in metres in the local frame of the actor. For a world target, pass its object, an optional offset in its frame, and an XYZ Euler offset in radians. Without a target object, position and orientation are world coordinates. Align **once** at entry using the intended point of contact. The moving hands must stay independent of the world object's transform. Use level ground and a target within reach. Only clips that read `workingHeight` adapt internally.
- `posture` overrides the starting stance. Use it for compatible variants. A full-body clip may own the pelvis and feet. Use the authored seated variants when they exist. Manual equipment is a clearance test. **Auto** uses the complete authored grips, transfers and props.
- `loop` and `hold` repeat until stopped, with subtle motion during holds. A one-shot completes once unless repeated explicitly. `duration` caps playback in clip seconds across repetitions. Speed scales elapsed time. `stop()` and `interruptWhen` defer cancellation to the next safe break or cycle end. `start` immediately blends into the selected request. For a safe transition, request a stop and start the next action from the completion callback. Use authored entry and exit clips for large posture changes.
- Each cue has a normalized `at` and a semantic `name`. Playback dispatches crossed cues with zero-based cycle number, including cycles spanned by a long frame. Scrubbing with `seek(seconds)` is silent. Use these cues for future sound synchronization. Animation does not decide resource changes.

## Wood, camp and rest

![Felling and splitting viewed at two angles](gallery/chop-split-01.png)

![Lifting a log, cooking, drinking and eating](gallery/lift-log-cook-stir-drink-canteen-eat-stew-seated-01.png)

![Lying down, waking, flint and firewood](gallery/rest-lower-rest-wake-fire-flint-fire-log-01.png)

## Hunting and fishing

Use **Inspect event** in the camera drawer to pause on a cue. Gold diamonds mark cues on the track. Searching a cue name such as `stock-contact` also finds the relevant clips. **Play next** runs the remainder of the current cycle once and switches to the chosen clip. For a coordinated transition, try `gun-raise` into `gun-shoulder`, then `gun-aim`. A planned sequence can use the same director completion callback described above.

![Shoulder contact, crouched stance and recoil](gallery/gun-shoulder-gun-crouch-gun-fire-01.png)
![Long gun reload, front quarter and side](gallery/gun-reload-01.png)
![Height adjustment, hide lift and roll](gallery/skin-hare-skin-deer-lift-deer-roll-deer-01.png)
![Trapping, carrying, a bite and landing](gallery/trap-retrieve-trap-carry-fish-bite-fish-land-01.png)

The long gun is an animation prop. The butt is the model origin. Grip, muzzle and shoulder points are shared across motions. Field dressing samples the same cross sections used for the deer and hare models. Small game uses a lower reach and a shorter stroke. The fishing line and pole bend procedurally. Casting is easiest to read from the side at 4×. No shot, trap, fishing or processing event changes world state.

## Homestead and reactions

![Hammer, saw, spade and sickle](gallery/shop-hammer-shop-saw-dig-spade-sickle-01.png)
![Stitch, stretch a hide, unfold a map and read](gallery/tail-sew-tail-stretch-map-unfold-journal-read-01.png)
![Water crops, milk a cow, open a door and chest](gallery/water-crops-milk-cow-door-open-chest-open-01.png)
![Lantern, exertion, sunlight and yawning](gallery/lantern-raise-hands-knees-weather-sun-gesture-yawn-01.png)

The same clearing at 23:30, with both ends of `lantern-snuff` viewed from the same angle. A local point light moves with the wick, illuminating clothing, props and ground. The cabin fire stays lit throughout.

| Candle burning | Candle out |
| --- | --- |
| ![Candlelight on the traveller](gallery/lit.png) | ![Lantern after blowing out the flame](gallery/dark.png) |

## Adding a motion

1. Choose a family in `src/animation`. Each exports `actions: Clip[]` and `props: Record<string, Builder>`. Add new families to `catalog.ts` once. Keep stable, unique IDs for saved test cases. Set category, duration, stance, mode, safe breaks, and event names. Optional `focus` moves the camera centre in root space. Set `view` in degrees if the prop obstructs the default angle.
2. Write a deterministic `sample(p,t,request)`. The base gait or posture has already been sampled. Change only the joints needed, using `keys` for timed poses, `ease` for transfer of weight, and analytic curves for continuous motion. Avoid storing frame history. Test backwards scrubbing. Do not advance the game, create a mesh, or emit a gameplay event inside the sampler.
3. Poses are in metres relative to the actor's feet. +Y is up, +Z forward, anatomical right is −X. Rotations are XYZ radians. `body` rotates at the pelvis, `head` relative to the torso. Feet are ankle targets with 10 cm of sole clearance in a neutral shoe. Use pole directions `kneeR/L` and `elbowR/L` for the intended plane of flexion. Keep the same pole through a loaded movement.
4. Place contacts first, then animate anticipation, acceleration, impact and release. A planted pose should keep both soles fixed. The solver uses 31.3 and 33.6 cm arm segments, two 44.3 cm leg segments, and up to 7 cm of shoulder travel. Move the torso and hips with the tool. Reach beyond this range is clamped. Check `p.target` against the object surface with **Skeleton & targets**.
5. Add exact contact cues, safe stopping phases and a matching end pose for a loop. See `axe.ts` for two hands sliding on one rigid object and `rest.ts` for clips with compatible endpoints. Test entries and exits in **Play next**. Keep sustained states separate from one-shot transitions.

## Creating compatible equipment

- Use `models.ts` primitives or authored geometry. `fixed` bakes opaque meshes into a shared vertex-coloured draw. Add animated subparts separately. Each builder receives a group in model coordinates. The attachment cache shares geometry and materials among repeated instances and removes inactive items from scene traversal.
- For a blade or haft, add a socket in `grips.ts`. Give `frame` orthogonal unit vectors along the shaft toward the index finger and toward a blade-fixed reference. Supply roll around the shaft and palm rake in radians. The clip can set `hold` to choose a variant. Animate the grip position for a sliding hand. Ramp `gripWeight` before right-hand contact, then supply the grip when the fingers close. The 73 mm wrist offset is removed before solving the 313 mm upper arm and 263 mm forearm. Ordinary walking keeps the hand and sleeve in one mesh. See the [grip studies](grips/).
- Choose a useful reference point such as the edge of a tool or the rim of a vessel. Define the right and left grips relative to it. Supply the **model transform first**, then derive the two hands. Avoid reading a solved bone to compute a tool that positions that bone.
- `put(p,id,pos,rot,rightGrip,leftGrip,key)` registers the prop. Omit a grip for a free hand. Give repeated parts different stable keys. A hand should have one active grip. Keep held models at unit scale. For a release, match the last held transform precisely before dropping the grip. A non-held prop can keep moving independently.
- Register commonly swappable props in `equipment.ts` with their generic wrist offsets. Keep the authored fit for tool-specific actions. A fitted garment should be built on the shared joints in `player.ts`. Check the underarm, neck, belt and knee in bent, stretched and prone poses.
- Keep static scenery and environmental targets under world ownership during integration. A demonstration tree, bed, animal, tool, hinged surface or field patch has no persistence. A clothing change may need a new clearance pass even with identical skeleton lengths.

## Reproducing the review

Run from the repository root after `npm ci`.

```sh
npm run build
node tests/director.mjs
node tests/rig.mjs --summary
node tests/transitions.mjs
node tests/catalog.mjs
STUDIO=1 node tests/sheets.mjs chop split --angles 55,side --zoom 6.1 --cols 7 --phases 0,.32,.48,.55,.578,.657,.86 --out docs/animation/gallery
```

Run `npm run preview` in a second terminal for the following browser checks. Set `CHROME` if Chromium is elsewhere. `OUT` selects a screenshot directory.

```sh
npm test
MOBILE=1 W=844 H=390 npm test
node tests/lab.mjs
MOBILE=1 node tests/lab.mjs
node tests/lantern.mjs
node tests/sheets.mjs --help
```

- Rig tests measure rendered joint transforms at 61 evenly spaced phases plus events and breakpoints. They check fixed lengths, reach, sole height, active grip positions, handle alignment, roll, blade clearance, wrist continuity, skeletal loop seams, and selected blade, shoulder and mouth contacts with automatic equipment. Omit `--summary` for the per-clip report. Transition checks cover coordinated sequences and world-space alignment. They also instantiate every model builder.
- Inspect the pictures as well. These tests cannot detect all collisions, sudden changes between samples, cloth penetration or an obscured hand. The studio does not simulate ground slopes, cloth physics, individual fingers or dynamic animal behaviour. Steam, line tension, thread, water and chip trajectories use authored approximations. The traveller keeps his boots and satchel in bed.
- For review use `--contacts` or exact phases, check both sides and rear, then repeat at `--angles 24 --pitch 40 --zoom 1`. Use the woodland view for a final check with actual lighting and foliage. Large props can hide the traveller from one side. For an unfamiliar object start at **Close-up**, orbit and zoom out to include the whole working area.

## Measured results

The release check sampled 209 clips in 26 categories at 13,434 poses. All 11,715 active hand-to-grip comparisons passed the 3 mm limit. A separate run verified world placement, 369 grips through coordinated transitions and all 194 model builders. The [catalog](catalog.md) reports the 192 prop IDs encountered in its sampling pass, including small parts used in visual effects. These counts include paired opening and closing actions, posture variations and the two sizes of field dressing.

### Ordinary gameplay

The baseline is [the checkpoint before this milestone](https://github.com/thewholegovernment/boreal/tree/playable-seasons-v1). Measurements used Chromium 156.0.8078.79 on Linux with SwiftShader, an emulated touch viewport of 844 × 390, DPR 1, Balanced graphics and 0.9 render scale. The animation playground remained closed. Each run used the same eastward walk from the cabin. The median covers eight timed samples, each comprising six 1/30 s updates, one render and a blocking pixel read. The second comparison ran the new build first, followed by a fresh build from the checkpoint. Both builds in each pair ran serially.

| Run | Checkpoint | Animation build | Change |
| --- | ---: | ---: | ---: |
| Initial | 2,271 ms | 2,406 ms | +6.0% |
| Reverse order | 2,409 ms | 2,431 ms | +0.9% |

All four runs recorded 122–125 draws and 223,157–236,440 triangles. In each pair, six PNGs were byte-identical, including the low-detail woodland view. The main JavaScript bundle grew from 181.21 to 194.42 kB gzip. The separately loaded lab uses 90.24 kB of compressed JavaScript and 3.27 kB of compressed CSS. Timing varied between runs. These measurements do not establish frame rate, heat or battery impact on a physical phone.

For a new measurement, start the production preview, run `mkdir -p /tmp/boreal-motion` and then `OUT=/tmp/boreal-motion node tests/motion.mjs`. Keep the browser, viewport, renderer and starting route consistent. Run a physical-device pass on the intended iOS and Android devices before wiring activities into normal movement.
