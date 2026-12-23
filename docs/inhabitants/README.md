# The people of Alderwick

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [The regional atlas](../high-water) · [Households and schedules](../../src/folk/roster.ts)

A good way to meet the village is to visit the forge just west of the green in the morning. Listen for an iron ring with an occasional long pause. Look for Hector Bell in a leather apron. Come back in the evening and look for the same apron across the road at the inn.

[![The green on a working morning](green.jpg)](green.jpg)

## Visiting

From the High Water portage open **River sketch → Alderwick → Freight road**. Pack for a long walk. The road ends on the green. Follow the cargo barrels east to the water. The mill is upstream from the dock. The crescent over the red porch identifies the inn, where the pallets and benches still work.

When someone has stopped, approach and tap **Greet** or press **E**. The prompt shows their occupation. Their name appears briefly as they acknowledge you. Choose [**Talk**](../conversations) with the same control to ask a question. Near a bench or bed, look for Talk in the list of actions. Residents leave the trail clear for the player. They can look over, nod or wave. At a staffed counter, choose **Trade** for the [Alderwick market and tavern](../economy). Pine Bank still barters.

For a quick look use **Menu → Developer → Survival simulation** and pick **Alderwick · Workday**, **Alderwick · Supper** or **Alderwick · Thunderstorm**. Choose **Apply** and close Developer. These scenarios reset conditions and change the current journey and its autosave. The destination **Basin · Alderwick** under **Travel** preserves your current time and weather.

## A working day

All images here come from normal gameplay cameras with the HUD on. The capture script places the traveller and sets the hour and conditions. The schedule supplies the people. Open any frame for the full image.

| Before the first blow | Across the green |
|---|---|
| [![Leaving home](morning.jpg)](morning.jpg) | [![Approaching the forge](street.jpg)](street.jpg) |
| **Hector leaves home** | **The forge on the west lane** |
| [![Anvil](forge.jpg)](forge.jpg) | [![Woodcutter and greeting](greet.jpg)](greet.jpg) |
| **At the anvil** | **A greeting at the splitting block** |
| [![Green from the south](work.jpg)](work.jpg) | [![Midday neighbours](crossroads.jpg)](crossroads.jpg) |
| **Another morning on the green** | **The midday meeting by the well** |

| Upriver | Down at the landing |
|---|---|
| [![Handsaw](mill.jpg)](mill.jpg) | [![Fishers by the canoe](pier.jpg)](pier.jpg) |
| **Abel at the mill** | **Mist on the water** |
| [![Fishing](wharf.jpg)](wharf.jpg) | [![A porter at work](freight.jpg)](freight.jpg) |
| **Ruth on the wharf** | **Luc brings in a case** |
| [![A half-made gate](gate.jpg)](gate.jpg) | [![Tilling](fields.jpg)](fields.jpg) |
| **Bastien working on a gate** | **Kit in the outer furrow** |
| [![Store frontage](yard.jpg)](yard.jpg) | [![Store counter](store.jpg)](store.jpg) |
| **The swept yard** | **The cook and storekeeper** |

## After work

Watch the green thin out as the light fails. Around seven the smith and sawyer can be found at the counter, with the Halls at the table. A few hours later the private windows darken in turn.

[![Supper by candlelight](inn.jpg)](inn.jpg)

| A summer storm | Later in the year |
|---|---|
| [![Rain on the green](rain.jpg)](rain.jpg) | [![Flurries on the green](snow.jpg)](snow.jpg) |
| **Outdoor shifts break up** | **Wool wraps and winter work** |
| [![Under cover](storm.jpg)](storm.jpg) | [![Warm windows](lanterns.jpg)](lanterns.jpg) |
| **A few hands shelter at the inn** | **After supper** |
| [![Empty lanes](night.jpg)](night.jpg) | [![Landscape touch controls](landscape.jpg)](landscape.jpg) |
| **The empty green at midnight** | **Landscape touch layout** |

<details>
<summary>Portrait touch layout</summary>

![Morning at the well](portrait.jpg)

</details>

## Nine homes

| Home | Residents |
|---|---|
| Farm | Kit and Simon March farm. Ines March sews. |
| Orchard | Henri Reed splits wood. Elise Reed sews. |
| Forge lane | Hector Bell works iron. Esther Bell is a potter. |
| Upper lane | Oren Finch carries freight. Lydia Finch tends a garden. |
| West end | Rafe Hall fishes. Joan Hall is a potter. |
| Garden | Luc Cole carries freight. Josie Cole cooks. |
| Hill | Abel Pike saws, Ada Pike farms and Rose Pike sews. |
| Court | Mara Vale keeps the inn, Tomas Vale cooks and Nell Vale sews. |
| Riverside | Gideon Moss keeps the store, Ruth Moss fishes and Bastien Roy is a carpenter. |

## What changes and what persists

The date sets departure offsets and an extra delivery every third day. Heavy precipitation and high wind send workers to shelter. A clearing front brings them back on foot. Snow and ice suspend hoeing and open-water fishing. Time away, sleep and loading reconstruct the current leg at the normal walking rate. A person may be a little further along after reloading during a detour or using a custom clock speed.

The households have stable identities. Each resident remembers the last subject you discussed. Payment, personal inventories and production remain outside this pass. Potters run errands and work around their homes. There is no pottery wheel. Private houses have working doors for residents, with no playable rooms behind them. Tools appear at the start of a job and are put away at the transition. People sidestep where space permits and may overlap in close quarters. They cannot trap the player against a wall.

## Checks

- `node tests/folk-routes.mjs` checks 107 connected stops, baked collision bounds, 132 date and weather combinations, a live storm diversion, the year boundary and a one-hour time skip at two frame rates.
- `node tests/folk-figure.mjs` samples 21,720 poses. `node tests/folk-worksites.mjs` checks tool contact against the actual work surfaces, including the saw cut and water beyond the pier.
- `node tests/folk-sound.mjs` checks distance, stereo position, shelter, muting and repeated cues. The five new synthesized clips cost 216,960 decoded bytes.
- With the built game served at `http://127.0.0.1:4193/`, run `node tests/folk-live.mjs` for a morning arrival, touch and keyboard greetings, supper, a reload, night, storm and winter. `node tests/high-inn.mjs` covers entry, sleep and departure. `node tests/folk-gallery.mjs` reproduces this gallery. Set `OUT` for another directory.

The overnight route test (`node tests/high-walk.mjs --overnight`) went from the cabin to White Meadow, gathered branches, took the freight road through Fir Cathedral, ate and slept at the inn, and returned across the bridge and ford. The traveller arrived home with five branches after 1,373 simulated minutes. The desktop and 844 × 390 touch runs of `npm test` both completed the original objectives.

### Rendering cost

`node tests/folk-profile.mjs` compared the production builds at c2bb7eb and 2221046. The test used Chromium 156 on a four-vCPU Linux cloud host with SwiftShader, touch emulation, Balanced quality, an 844 × 390 viewport and a 759 × 351 drawing buffer. Three warmups preceded nine frames per scene. The action clock advanced 40 ms a frame with the hour and weather held fixed. Counts describe the last frame. Times are median milliseconds for step and draw submission.

| Scene | Draw calls before → after | Triangles before → after | Submission ms before → after |
|---|---:|---:|---:|
| Green, 10 am | 54 → 72 | 121,612 → 140,634 | 6.6 → 10.0 |
| Inn, 7.15 pm | 53 → 73 | 115,473 → 137,687 | 6.3 → 5.0 |
| Forge, 10 am | 54 → 64 | 133,146 → 142,108 | 4.5 → 5.6 |

The extra work is concentrated in town. Counting draws is more reliable here than measuring speed. Software rendering and blocking pixel readback took hundreds of milliseconds and varied considerably between runs. The shorter submission time at the inn is within that variation. A physical phone test is still needed, especially when entering the busy common room.
