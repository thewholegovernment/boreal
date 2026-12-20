# Boreal

[**Play on GitHub Pages**](https://thewholegovernment.github.io/boreal/) · [Animation playground and gallery](docs/animation) · [Wilderness gallery](docs/screens) · [Milestone review](ROADMAP.md)

A short, single-player wilderness walk made with TypeScript, Three.js, WebGL 2 and Vite. All of the meshes, materials, textures and animation come from code in this repository.

![The cabin during a December snowfall at dusk](docs/seasons/winter-dusk.png)

Gather three wood bundles tied with yellow cord. Take the bridge east of the fire, follow the red cloth on the stone cairns uphill, then find the cabin again. You can also follow the water upstream to the falls or explore the western forest loops. Beyond the trail, look for the western fen, the old pine stand, the burn scar and the northern lake. The woods are open to exploration. Time passes without a deadline. Reloading starts a fresh walk in late summer.

## Animation playground

Choose **Menu → Developer → Animation playground** or open Developer with the backtick key. Search the [catalog](docs/animation/catalog.md) for “split firewood” and pause on **wood-impact** using **Inspect event**. Drag around the actor or switch to **Woodland**. The regular walk pauses and resumes on exit. See the [illustrated guide](docs/animation) for playback controls, contact sheets and animation authoring.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | WASD or arrows | Drag the stick |
| Run | Hold Shift | Tap the runner to toggle |
| Collect nearby wood | E | Tap Collect wood |
| Zoom | Scroll or + / − | Pinch the scene |
| Reset camera | R | Menu → Developer → Reset camera |
| Afternoon or dusk | Sun or moon | Sun or moon |
| Fullscreen landscape | F or expand | Expand |
| Field guide and quality | Esc or menu | Menu |
| Developer tools | Backtick or menu | Menu → Developer |
| Clean screenshot | H to hide or restore | Menu → Hide interface, then tap the scene to restore |
| Export scene | Menu → Capture PNG | Menu → Capture PNG |

A modern WebGL 2 browser is required. Landscape works without fullscreen. If orientation lock is unavailable, rotate the device manually. High is the desktop default. Balanced is the touch default. Try Low or reduce render scale in the field guide if needed. Native screenshots remain available.

## Exploring the seasons

Open **Menu → Developer**, or press the backtick key. Choose **Environment presets** for a quick comparison. To see the winter scene above, stay in the starting clearing and choose **Winter dusk at the cabin**. Presets hold time and weather wherever you stand. Movement, water, smoke, falling precipitation and the original objectives remain active.

- Select **Travel to**, then **Go to landmark** to visit any of the 19 sites. Try **Old pines** in a snowstorm and **Pool** in a thunderstorm.
- Drag **Time** or set **Day length**. The default day takes 24 minutes. The fastest setting advances one game day per second.
- Expand **Calendar & weather** to set the date or move through a season. A date change samples the forecast and typical ground conditions. The calendar uses 365 days every year.
- Change the weather, intensity, temperature, wind strength, direction of travel, snow, ice, wetness or fog. Manual edits hold conditions. To resume after a preset, enable **Automatic environment** and choose a running day length.
- Switch on **Performance** for frame rate, main-pass draws, triangles and drawing-buffer size. Quality and scale are in the field guide.

The seasonal effects leave travel rules unchanged. Ice can form over deep water. Cross at the bridge or a shallow ford.

| Spring thaw | Summer afternoon |
| --- | --- |
| ![The spring clearing](docs/seasons/thaw.png) | ![The summer clearing](docs/seasons/summer.png) |
| **Autumn mist** | **Winter dusk** |
| ![The autumn clearing](docs/seasons/fall.png) | ![The winter clearing](docs/seasons/winter-dusk.png) |

[Thunderstorm at the falls](docs/seasons/storm.png) · [Blizzard in the old pines](docs/seasons/snowstorm.png)

## Local development

Use Node 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

For a production check run `npm run build` and `npm run preview`. Vite serves the build at port 4173 by default. The site works under a project subdirectory. No environment variables or external asset services are needed for play.

With the preview running, use another terminal for browser tests. Set `CHROME` to your Chromium or Chrome executable if it differs from `/usr/bin/chromium`. Set `URL` to a different running site if needed, including its trailing slash.

```sh
npm test
MOBILE=1 W=844 H=390 npm test
OUT=docs/screens node tests/gallery.mjs
```

The gallery script overwrites its named captures. To inspect without replacing them, use a separate OUT directory. `tests/motion.mjs` writes a short series of moving frames to an existing OUT directory. Timing includes synchronous GPU readback. To repeat the winter dusk stress test, set `STRESS="Old pines"` or `STRESS=Cabin` when running that script.

Use `OUT=docs/seasons node tests/play.mjs summer,Cabin,summer winter-dusk,Cabin,dusk` for stills from presets. Set `CHECK=1` to run the objective and control tests before capturing. The standard tests sample a year of weather at two time steps and check connectivity to every landmark.

## Pages

The [workflow](.github/workflows/pages.yml) installs locked dependencies on Node 22, type-checks, builds and publishes only `dist` on pushes to main. After deployment it opens the published URL in Chromium, checks rendered pixels, plays the touch and keyboard tests and checks the animation playground. For a new repository, enable Actions and select **Settings → Pages → Build and deployment → Source → GitHub Actions**. Push to main or choose **Actions → Publish Boreal → Run workflow**. Check build, deploy and verify separately. The target here is `https://thewholegovernment.github.io/boreal/`.

## Original prototype captures

The original playable milestone is tagged [playable-woodland-v1](https://github.com/thewholegovernment/boreal/tree/playable-woodland-v1). These are WebGL frames from desktop Chromium at 1920 × 1080 and touch emulation at 1688 × 780. No external enhancement.

| View | Capture |
| --- | --- |
| Cabin | [Afternoon](docs/screens/clearing.png) · [Dusk](docs/screens/dusk.png) · [Gameplay](docs/screens/gameplay.png) |
| Traveller | [Walking at normal zoom](docs/screens/traveller.png) · [Mobile landscape](docs/screens/mobile.png) |
| Woodland and water | [Dense woodland](docs/screens/woodland.png) · [Pool](docs/screens/pool.png) · [Falls](docs/screens/waterfall.png) · [Bridge](docs/screens/bridge.png) |
| Ascent | [Uphill trail](docs/screens/trail.png) · [Rocky ridge](docs/screens/ridge.png) · [Lookout](docs/screens/lookout.png) |

## Continuing development

[Project conventions](AGENTS.md) · [Art direction](ART_DIRECTION.md) · [Architecture](ARCHITECTURE.md) · [World building](WORLD_BUILDING.md) · [Asset catalog](ASSET_CATALOG.md) · [Testing, known issues and next priorities](ROADMAP.md)
