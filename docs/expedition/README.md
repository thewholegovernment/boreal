# A night in East Hollow

[Play Boreal](https://thewholegovernment.github.io/boreal/) and choose **Continue** or start a game. Pause in the cabin or its clearing and choose **Overnight expedition**. A trip uses your current survival save. Opening the [terrain survey](https://thewholegovernment.github.io/boreal/?survey) still lets you walk the same land without spending supplies.

![The packing list and the profile of the trail to East Hollow](planning.jpg)

**Leave in the morning.** Take the camp kit from the chest. Count ready meals, check the canteen and leave room for the weight of hides. Flint and steel need kindling and tinder. Pitching the canvas requires a bedroll. If you left yours elsewhere, retrieve it first or decide whether to risk the trip.

## The outward walk

Choose **Walk east** on the path. Walk by hand whenever you like. Steering or tapping **Stop** cancels the trail follower. The menu opens the trail journal, where you can reverse direction mid-trip. **Travel pace** toggles 1× and 3× playback while following the path. The clock and player speed change together. At an ordinary walking pace, plan on about 17 real minutes each way before stops. A heavy load takes longer.

| Stop | What to look for |
| --- | --- |
| Western Spruce | The western post leads back to your cabin. |
| Cinder Wood | Cache a ration or some fuel in the old burn. |
| Gravel Ford | Choose **Walk to water** and fill the canteen. Boil water at a lit ring. |
| Granite Woods | Last camp before Windward Heights. Judge the remaining light before the climb. |
| East Hollow | Check the cache for hides, powder, hardtack and wood. Its contents are finite. |

![Leaving food and firewood in Cinder Wood](cache.jpg)

A rust-coloured cloth marks each ring. Automatic walking stops here. **Camp & cache** opens the local stores. Take or leave one item per tap. A filled cache has a tied parcel. Perishables age even after you walk away. Each site has one small supply of deadwood. Leave enough fuel for the next night.

## Stay or turn back

![A late return would put the traveller on the trail after sunset](warning.jpg)

**Risk the walk home** lets you set out despite the warning. You can turn around or stop at the next ring. There is no protection against injury, hypothermia or exhaustion. The estimate assumes continuous walking at your current load and condition. It cannot predict every stop or change of pace.

![Sleeping under canvas by a fire at dusk](sleep.jpg)

Choose **Pitch canvas & bed**, light the fire and add wood. Tap the satchel to eat or drink. Sleep four or eight hours, or until dawn. The simulation continues through the night. A fire can go out and cold, thirst or hunger can interrupt sleep.

![The same clearing at first light, after the fire has gone out](dawn.jpg)

**Pack up shelter** before walking west, or leave your bedding here for another trip. Returning to Western Spruce opens the way back to your original location. Bring the hides to the cabin frame or trade at Pine Bank. The home chest, field caches and your satchel are separate stores.

![Returning to Western Spruce with a hide and pelt on day two](return.jpg)

## Controls and checks

On touchscreens, steer with the stick, tap the contextual action and use the journal for either direction. [Portrait view](portrait.jpg). On desktop use WASD, Shift to run, T to follow or stop, E to interact, I for provisions, M or Esc for the journal. The Trail journal pauses play and quiets the soundscape. Time and sound continue while you inspect provisions, manage a cache, choose a camp or consider a journey. Set out again with Walk east or Walk west when you’re ready. **Save & return to title** and **Continue** resume in the valley. Refreshing during work keeps committed effects and elapsed time. It cancels unfinished work.

The trail uses four fixed camps. The transition between cabin and trailhead loads a separate landscape. Free placement, hunting and trading stay in the existing regions. The trail uses the same local survival slot, with a backup of the previous version on migration.

Run `URL=http://localhost:4192/ node tests/expedition.mjs` against a production preview. This test uses Chromium with software WebGL and emulated touch. It walks the full route with the terrain worker, stepping movement and survival between rendered checkpoints. It checks cancelled work, supplies, a reload, Continue, sleep, the return, a second departure and a separate forced blizzard. Screenshots above are 844 × 390 except the 378 × 628 portrait view. These checks do not measure physical phone performance.
