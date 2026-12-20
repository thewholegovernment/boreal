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
