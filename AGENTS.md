# Working on Boreal

Boreal is a single-player browser game set in the wilderness of eighteenth-century northern North America. Keep the original cabin walk and both objectives playable as the surrounding world changes. The wilderness, solar clock, weather and four seasons share a single map.

## Setup and validation

- Work in this checkout. Use Node 22.12+ and npm. Run `npm ci`, then `npm run dev`. The production gate is `npm run build` (strict TypeScript and Vite).
- Run `npm run preview` after a build. In a second terminal run `npm test`, then `MOBILE=1 W=844 H=390 npm test`. Set `CHROME` to a Chromium-compatible executable if it isn't at `/usr/bin/chromium`. The tests drive Chromium with Playwright Core. See README for URL selection and screenshot tools.
- Use the real game for visual changes. Inspect movement at the cabin, dense woods, bridge, pool, falls, uphill turns and lookout. Repeat at dusk and phone size. Check shadows, intersections, foliage cuts, feet, paths and silhouette contrast at ordinary zoom.
- For environmental changes, compare the same view through spring thaw, summer growth, autumn leaf fall and winter snow. Check sunrise, night, wind, fog, rain and ice. Inspect transitions in automatic mode as well as manually selected states. Check the outer stands and stream fords on foot.
- Preserve the whole trip through the two readability tests. Act on any visual contradiction even when the keyboard test passes. Share the ordinary play URL without the inspection query string.
- Keep built files out of Git. GitHub Actions publishes dist from main. A push to main changes the public game. Use an appropriate development branch for unrelated changes.

## Design constraints

1. Make all scenery, textures, characters and effects from original code. No external assets, model packs, AI images, copied sprites, or stock textures. SVG controls are hand drawn in the HTML.
2. Preserve the elevated, camera-relative 3D view. Protect the player silhouette, readable paths and natural barriers. Use spatially selective occlusion and intentional breaks in overlapping crowns. Keep dense stands elsewhere.
3. Author geography, routes and landmarks by hand. Seed local variation for reproducibility. Keep reusable generators separate from placement and keep physics and rendering on the same surface.
4. Preserve accessible desktop and simultaneous touch controls, clean captures, adjustable quality and fullscreen fallback. Never require a browser capability like orientation lock to move.
5. Keep tools, buildings, clothing and plants credible for this setting. Leave story, allegiances and specific historical events open. Keep survival meters, inventory, crafting, combat, wildlife, interiors, dialogue, construction, audio and persistence outside this milestone.
6. Keep units in metres and seconds. Prefer typed, named interfaces and small modules. Batch repetitive geometry by spatial area. Avoid allocating GPU resources per frame. Check custom material hooks whenever the Three.js revision changes.
7. Update ART_DIRECTION.md, ARCHITECTURE.md, WORLD_BUILDING.md, ASSET_CATALOG.md and ROADMAP.md when their guidance changes. Record the device, viewport, preset and renderer with any performance claim.
8. Use `Environment` for the date, solar time, weather, wind and surface conditions. Preserve reproducible changes across seasons. Keep real-time movement and animation independent of calendar speed. Check the year boundary and the paused clock after changing the simulation.
