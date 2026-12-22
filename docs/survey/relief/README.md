# Reading the slope

[Visit Granite Woods](https://thewholegovernment.github.io/boreal/?survey&station=Granite%20Woods) · [Visit Upper Ledge](https://thewholegovernment.github.io/boreal/?survey&station=Upper%20ledge) · [Survey guide](..)

## Granite Woods · 36 m

The stand of pines behind the trail sits about 2.4 m above the traveller. Look for the brighter turf at the crest and the shadow where the exposed rock meets the path. The gentler slope in front stays grassy.

| Before | After |
| --- | --- |
| ![The old grey strip blended into the trail](bank-before.jpg) | ![The lip of the bank, exposed rock and sheltered foot now separate](bank.jpg) |

## Upper Ledge · 30 m

The mountainside rises behind the player. The near edge of the trail rolls over into a drop of about 10 m. Follow the rim from the grass on the left to the slate on the right. The bases of the tallest rock columns now reach down toward the path.

| Before | After |
| --- | --- |
| ![The bases of rock pillars disappeared into a smooth slope](ledge-before.jpg) | ![Rock columns meet the path above a darker cliff with a broken grass rim](ledge.jpg) |

## Winter dusk

Snow collects on the shoulders and leaves the steeper faces exposed. Try **Follow trail**, then **Traverse → Walk west** to see the edge in both directions.

| Granite Woods | Upper Ledge |
| --- | --- |
| ![Snow on the high ground above a dark bank](bank-snow.jpg) | ![A continuous strip of snowy trail between two rock faces](ledge-snow.jpg) |

## Capture notes

These are game renders from Chromium on Linux using SwiftShader, Balanced quality and an emulated 378 × 628 touch viewport at device scale 2. Each pair uses the same position, camera, zoom, season and time of day. The earlier build was [f2a8b25](https://github.com/thewholegovernment/boreal/commit/f2a8b25). The public links start with the survey's normal clock and weather.

Run `RELIEF=1 OUT=/tmp/relief node tests/survey.mjs` against the production preview on port 4188. The test opens each viewpoint directly, checks its height, walks both directions and returns at winter dusk. The terrain tests also sample both sides of tile seams and check the widened rock bases against movement.
