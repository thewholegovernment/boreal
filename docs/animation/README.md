# Boreal animation studies

Open **Menu → Developer → Animation playground**. On a keyboard the backtick opens Developer directly. The left drawer groups motions and filters names and IDs. The right drawer controls camera, equipment, blending and joint visualization. In landscape on smaller screens use the library and sliders icons in the top bar.

- Drag the stage to orbit, pinch or scroll to zoom. **Gameplay** restores ordinary camera scale and pitch. **Close-up** restores the inspection framing.
- Switch between the lit **Studio** and the **Woodland** at your current location. Find level, open ground when assessing a furniture pose. Hills can raise the woodland camera for visibility.
- Press Space to pause or play. Drag the playhead or step with the arrow buttons in 1/30 second increments. Change speed and loop independently. Select another clip with blending enabled to study transitions.
- **Auto** shows the equipment authored for a clip. Other choices test fit and clearance. The eyes icon hides the interface and tapping the image brings it back.
- **Exit** restores the previous game. Time, position, weather, camera and objectives stay in place. Props have no effect on the playable scene.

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
