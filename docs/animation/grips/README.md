# Blade and handle studies

Open [Boreal](https://thewholegovernment.github.io/boreal/) and choose **Menu → Developer → Animation playground → Trim branches**. Leave equipment on **Auto**. Pause and scrub to 0.34 s and 0.63 s, then drag to orbit. The skeleton overlay marks the axis through the gripping hand, the knuckle direction and a short crossbar toward the thumb.

![Opposing profiles of Trim branches at normal speed followed by quarter speed](trim.gif)

The preview uses the playground clock at 1× and 0.25×. Each half of the screen shows the same instant. The source motion lasts 1.05 seconds.

## Overhead windup

[Compare both raised poses with the previous build](overhead.jpg). From guard to peak, the handle now sweeps through 50.5° for **Trim branches** and 89.3° for **Split firewood**, measured in side profile. Both arcs grew by about 20%. The hands lead the descending axe away from the forehead. Contact stays at 0.607 s and 1.110 s respectively.

## Original grip comparisons

The following studies and measurements document the [grip correction](https://github.com/thewholegovernment/boreal/tree/6b793cd) before the longer windup.

The first and third columns are from [the checkpoint](https://github.com/thewholegovernment/boreal/tree/1de8a81). The adjacent columns show the revised motion at the same phase, pitch, azimuth, scale and framing. The detail crops use a common fixed focal point per row. Open the images at full size for the hands.

- [Close-ups of the fists and cuffs](close.jpg)
- [Hatchet windup, edge contact, hold and recovery](hatchet.jpg)
- [Felling and splitting at impact](axe.jpg)
- [Oblique views of both axes](detail.jpg)
- [Skinning and slicing at the table](knife.jpg)

![Matched grip close-ups](close.jpg)

## What changed

The old solver inferred hand roll from the forearm and shaft. That plane becomes ambiguous when the directions approach parallel. A centered handle could pass through the side of the solid hand even with zero positional error. The original elbow and torso motion also left too little room for the striking arm.

The new closed hand has a passage through the fingers and a mirrored thumb. The blade and shaft define the hand frame. The wrist follows from the grip center and the authored angle of the palm. The elbow solver then reaches the wrist. The sleeve takes the axial twist, leaving the wrist free to bend in two directions. Hands can slide down the handle while keeping a fixed orientation relative to the bit.

For **Trim branches**, the table shows the included shoulder–elbow–wrist angle and the torso's forward rotation in degrees. Larger elbow angles mean a straighter arm. The 0.63 s pose is the hold just after the hit.

| Time | Elbow before | Elbow revised | Torso before | Torso revised |
| --- | ---: | ---: | ---: | ---: |
| 0.340 s | 98 | 108 | −3 | −4 |
| 0.550 s | 100 | 93 | 21 | 14 |
| 0.607 s | 62 | 124 | 45 | 17 |
| 0.630 s | 54 | 125 | 49 | 17 |
| 0.750 s | 108 | 115 | 19 | 15 |

The full axe uses separate upper and lower holds for felling and splitting. The studio tree and splitting block moved 7 cm and 17.8 cm farther forward respectively. The knife holds distinguish drawing, short cuts on deer and hare, tensioning the hide, portioning, carving, whittling and honing. The fish knife, table knife, belt knife, hide scraper and sickle have their own frames.

## Reference and review

- [Dartmouth woodsmen, Woodsmoke 1982, page 1](https://github.com/dfkotz/spring-meet/blob/main/files/woodsmoke1982.pdf) informed the staggered feet, different elbow paths and close hand spacing at the tree.
- [Two-handed overhead windup](https://media.githubusercontent.com/media/Az0202/Jarheads/main/Project%203/DATA/DeepGuardDB_v1/SD_dataset/real/4644966192.jpg) shows the relative height of the head and hands.
- [Raised hatchet](https://raw.githubusercontent.com/aBrainBox/Axe_Throwing_Hatchet_Lounge/HEAD/assets/images/open-lane.jpg) shows a throwing windup. It was useful for the grip only. The one-handed branch strike was authored and checked against the branch in the studio.
- [Outdoor knife work](https://raw.githubusercontent.com/aresinthestars/bushcraft-is-life/HEAD/img/cuchillo.jpg), [opposite-side fixed-blade grip](https://raw.githubusercontent.com/mikerae/html-and-css-essentials-portfolio-project/HEAD/assets/images/batoning.jpg) and [seated whittling](https://raw.githubusercontent.com/gabrielsoors-cmd/backwoods-festival/HEAD/images/foto/backwoods-2026-taljning-800.webp) show how the wrist, thumb and support hand relate to the blade.

The photos were references only. All in-game geometry is original. The finger groups close as one pose. The checks use blade segments and hand centers, so they cannot rule out every surface intersection at extreme magnification. Arbitrary manual gear swaps are clearance previews. Check an authored action in Auto for contact with the world.

To reproduce the profile studies from either revision, run the following command with Chromium installed. Use separate output directories.

```sh
STUDIO=1 node tests/sheets.mjs trim chop split --angles 270,90 --phases .32381,.578,.60,.714286 --cols 4 --rows 2 --pitch 14 --zoom 8.4 --width 366 --height 310 --out /tmp/profiles
```
