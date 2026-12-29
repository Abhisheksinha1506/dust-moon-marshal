# Dust Moon Marshal

![Concept art: A duster-clad gunslinger faces raiders and a hexagonal war machine in a canyon outpost at high noon.](docs/concept-art.svg)

Sci-fi western shooter in three chapters with three weapons and a final showdown.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://dust-moon-marshal.vercel.app

![dust-moon-marshal Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["begin, layer, paintGround, mem"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Wave-based combat** — escalating enemy waves per chapter with a
  clear-to-advance gate.
- **Three weapons** — sidearm (unlimited), rifle (120 rounds), and
  blaster (30 rounds, found as a power-up drop), cycled with Q.
- **Four enemy types** — raiders, scouts, robots, and the hexagonal
  WARD DEFENDER boss with radial bullet volleys.
- **Power-up drops** — medkits, ammo restocks, and blaster pickups
  from kills.
- **Score and chapter pips** — persistent score across chapters and
  a three-pip progress indicator.

## How to Play / Controls

- **WASD or arrow keys** — move the trooper
- **Mouse** — aim (faint aim line shows line of fire)
- **SPACE or left click** — fire the current weapon
- **Q** — cycle sidearm → rifle → blaster
- **ENTER** — start, advance chapters, restart

## Getting Started

No build step or dependencies. Open `game/index.html` in a modern
browser and press ENTER. The simulation core is DOM-free —
`node game/tests/smoke.js` runs the whole campaign headlessly.

## Game Content

Chapter 1 fields raiders and fast scouts across three waves. Chapter 2 mixes in rifle-toting robots across four.

## Project Structure

```
game/
  index.html        — canvas shell
  js/data.js        — chapters, weapons, enemy stats
  js/sim.js         — headless sim: movement, AI, waves, boss
  js/render.js      — desert dusk renderer, HUD, banners
  js/game.js        — input, menus, chapter flow
  tests/smoke.js    — 11-check headless suite
wiki/               — design documentation pages
docs/               — build plan, known issues, playtest notes
```

## Playing the Long War

The sidearm never runs dry, so it is the reliable fallback when the
rifle runs low; the blaster hits hard but its thirty cells vanish
fast — treat it as a boss weapon and pick up ammo drops aggressively.
The WARD DEFENDER's fan volleys punish standing still: keep strafing,
and watch the edge bounces that flip its patrol direction. Medkits
cap at full health but can be held in reserve by avoiding damage
entirely.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
