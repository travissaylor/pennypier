# Pennypier

**Play it: https://travissaylor.github.io/pennypier/**

You have one lemonade table, $18 and a short stretch of planks over the sea. Mix a good jug, read the sky, and put every coin back into the pier, until there is a roller coaster out over the water with your name on it.

Pennypier runs in the browser on phones and laptops. It is free, it has no ads and nothing to buy, and it keeps your progress on your own device.

| The first day | A morning | A full afternoon | The coaster board |
| --- | --- | --- | --- |
| ![One lemonade stand on a short pier](docs/start.jpg) | ![The morning board with the forecast, the crowd and the recipe](docs/morning.jpg) | ![A long pier full of stalls, rides and visitors](docs/busy.jpg) | ![A coaster laid out over the sea](docs/coaster.jpg) |

![The pier at night, with every bulb lit](docs/dusk.jpg)

## How to play

Every day has three parts.

1. **Morning.** The chalkboard shows the weather, who is coming and what is happening in town. Mix the lemonade for that crowd, set a price, buy stock, and choose what each stall puts out. Forecasts for tomorrow can be wrong.
2. **Day.** The gate opens for about a minute. Change the price, send for more stock, or ring the bell to call people over. Thoughts over people's heads say what is wrong. You can pause at any time.
3. **Evening.** The till is counted. People tell you what they liked and what they did not. Then build.

Things that help:

- Three goals are always at the top of the screen: one for now, one for this stretch of pier, and one to dream about.
- Where you build matters. A loud ride spoils a quiet tea room and the benches beside it. The building screen says so before you pay.
- A new building can be undone for its full price until the gate opens.
- The same plan every day stops working. Crowds tire of it, the weather turns, and the town has festivals, rival carts and herring runs.
- You cannot lose the pier. If you cannot cover the wages, the shop puts them on the slate and you pay it off as you earn.

The first pier takes about four to six hours. After that there are four more towns, each with its own weather, crowd and rules, and then a coast that does not end.

### On a laptop

| Key | What it does |
| --- | --- |
| Arrows or W A S D, mouse drag, wheel | Move and zoom |
| Enter | The main button |
| B | Build in the morning, ring the bell in the day |
| G | Open the book |
| Space, 1, 2, 3 | Pause, and the three speeds |
| + and - | Lemonade price during the day |
| F | Swap sides when placing |
| Escape | Close or go back |

### Put it on your home screen

- **iPhone or iPad:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, open the menu, then tap **Install app** or **Add to Home screen**.

After the first visit it also works with no connection.

On an iPhone, the home screen copy and Safari keep separate progress. To carry a game across, open the book and then **Settings**. Tap **Save a copy** in one and **Load a copy** in the other.

## Run it locally

You need Node.js. CI uses version 26.

```sh
npm ci
npm run dev       # http://localhost:5210/pennypier/
npm test          # rules, saves, and computer players on a short run
npm run build     # type check, then the finished site in dist/
```

The rules of the game are in `src/sim`. They run at a fixed step from a seed and know nothing about the screen, so the same inputs always give the same day at any speed. `src/render` draws it, `src/ui` is the panels, and `src/app` holds them together.

Computer players measure the balance. This one plays the first pier sensibly with seed 1:

```sh
npm run bots -- sensible 1
```

The other styles are `careless`, `expert` and `repeat`. Every merge to `main` is tested, built and published by GitHub Actions.

All the art, music, sounds and lettering are made by code in this repository. See [CREDITS.md](CREDITS.md). The original design is in [BRIEF.md](BRIEF.md).
