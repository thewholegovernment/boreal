# Putting food by for winter

[Play Boreal](https://thewholegovernment.github.io/boreal/) · [Life at the cabin](../survival) · [Fishing](../fishing) · [Hunting](../hunting) · [Trapping](../trapping)

**Continue** keeps your journey. The larder starts empty. Existing fish keep their dates. Provisions that had no age in older saves start fresh, including any venison you left in the chest. Check it on your first morning back.

![The larder under the rear window between the bed and the hearth](shelves.jpg)

## A first batch by the cabin

1. Take some **Raw venison** from the chest. Select the rest and choose **Put by** to move it straight to the cool larder. Bring your knife.
2. Go outside to the fire ring. Light it and **Add firewood**. In bad weather feed it a second billet. Tap the fire again or press **E**. Scroll to **Preserve on the rack** and choose **Smoke venison**.
3. The rack comes down when the work is done. Take the dried meat inside. At the rear window, open the larder, switch to **Satchel**, select **Dried venison** and choose **Store** or **Store all**. From the chest you can switch to **Larder** first to choose that destination.
4. Open **Winter stores** at the bottom of either storage page. Tap a shelf under **Use first** to go straight to the food that will spoil first. Take a portion and eat it from the satchel.

![Winter stores with just over five days of prepared food and two raw portions](winter-stores.jpg)

Each day's estimate allows 65 points of hunger for light activity and sleep. An arduous day in the cold can cost more. Only ready food in the chest and larder counts. Raw food needs a fire, carried food might leave with you, and caches may be a day's walk away. Check the dates too. The estimate counts today's meals and makes no prediction about future losses.

The current journal also shows [firewood at home](../firewood), with a reserve for the hearth.

## Heat, smoke and time

Roast meat at the hearth for a filling meal. To bring back lighter, longer-lasting provisions, smoke it outdoors. The same rack works beside an outdoor campfire in either region. Each batch uses the oldest portions first and preserves one portion per ingredient.

| Outdoor work | Bring | Maximum batch | Game minutes | Result |
| --- | --- | ---: | ---: | --- |
| Smoke venison | Raw venison and knife | 3 | 90 | Dried venison |
| Smoke hare | Hare meat and knife | 3 | 75 | Smoked hare |
| Smoke trout | Trout cleaned with a knife | 3 | 90 | Smoked trout |
| Dry berries | Wild berries | 6 | 60 | Dried berries |
| Dry chanterelles | Chanterelles | 6 | 45 | Dried chanterelles |

| Meat | Forage |
| --- | --- |
| ![Venison strips on the rack](dry.jpg) | ![Drying berries in a shallow tray](dryBerries.jpg) |
| ![Smoking two portions of hare](smokeHare.jpg) | ![Drying sliced chanterelles](dryMushrooms.jpg) |

Start with a steady flame and at least 15 minutes of fuel beyond the working time. Wind and rain can consume the margin. Stopping leaves the ingredients in your satchel and spends the time and fuel already used. Food can spoil during work. A stopped or interrupted batch must be started again.

Gather when the fruit is ripe. Chanterelles begin in June. The earliest berry bushes bear around the end of June. Patches finish at different times in autumn. Berries yield once per year. A chanterelle patch picked at least a week before a soaking rain can give one smaller [second harvest](../changing-wilderness). In winter you can still bait a box trap with dried berries. Fresh berries are used first.

## What will keep?

A clock on a stack warns when its oldest portion is running short. Check the estimate after moving food. The same meat ages slowly in the cold and quickly beside a warm hearth. Even a frozen cache ages. The clock runs during travel, sleep and work. Closing the game pauses it.

| In-game food | Ordinary storage at mild temperatures | Cool larder at mild temperatures |
| --- | ---: | ---: |
| Whole trout | 12 hours | 30 hours |
| Cleaned trout, raw hare, fresh chanterelles | 1 day | 2½ days |
| Raw venison, roast trout, roast hare | 1½ days | 3¾ days |
| Roast venison, fresh berries | 2 days | 5 days |
| Smoked trout | 12 days | 100 days |
| Smoked hare | 40 days | About 133 days |
| Dried venison, dried berries, dried chanterelles | 60 days | 200 days |
| Hardtack | Indefinite | Indefinite |

These are game balance values for fresh portions at a steady 5–20 °C in the chosen storage location. Each portion ages separately. Cleaning trout carries over its remaining fraction of freshness. Cooking or preserving food past half its life reduces how long the result will keep. Moving stacks never resets their age. Spoiled portions disappear. For raw food with less than two hours left, **Discard one** in the satchel lets you remove the oldest portion after confirmation.

| A short window for hare meat | The same kind of meat after smoking |
| --- | --- |
| ![Hare meat with a warning clock](use-soon.jpg) | ![Smoked hare in the cool larder](larder.jpg) |

## A well-stocked cabin

| Empty | Stocked |
| --- | --- |
| ![Bare shelves by the bed](empty.jpg) | ![A full larder by the lit hearth](full.jpg) |

![Detail of tied provisions, basket, crocks and lower shelves](full-detail.jpg)

The last three views use staged stock for comparison, with the camera closer for the detail. The shelves represent the kinds of food and how much you have put away. Use the journal for exact counts.

## Reproducing the checks

- `node tests/larder.mjs` tests travel, both climates, old and fresh portions in one batch, interrupted work, expired ingredients, bait, the harvest year and clock steps at 15, 30, 60 and 120 updates per second.
- In the 88-day storage trial, the natural forecast runs from September 4 to December 1 with personal depletion suspended. Two portions of dried venison and one each of smoked trout, smoked hare, dried berries and dried chanterelles last in the larder. The raw venison there and the corresponding perishable supplies in the pack are gone. This checks storage in isolation.
- `node tests/pack.mjs` and `node tests/save.mjs` cover movement between stores, corrupt dates, save migration, backups and reloads.
- Run `npm run build`, then `npm run preview`. In another terminal use `OUT=/tmp/boreal-food node tests/provisions.mjs` for the browser captures. The test uses Chromium at 844 × 390 with touch emulation, steps the game between visits and supplies hare and cleaned trout. It gathers both plants, takes venison from the chest, interrupts a batch, works all five recipes, saves, loads and eats. For a separate winter check it sets the winter weather and advances a week with personal depletion suspended.
