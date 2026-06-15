# 🤖 Tiny Robots

**Tiny Robots** is a puzzle-strategy crowd-guidance game. A stream of adorable
miniature robots marches out of a damaged drop pod and walks forward without
thinking. Your job is to install specialized **gadgets** on individual robots to
guide enough of them safely through a dangerous industrial facility and into the
glowing charging portal — before the mission timer runs out.

You never control the robots directly. You redirect traffic, bridge gaps, drill
shortcuts, and hold back the crowd, turning chaos into a clean rescue operation.

> A modern reimagining of the classic crowd-guidance genre, built around robots,
> gadgets, and industrial rescue.

---

## 🎮 How to play

1. **Arm a gadget** from the rack at the bottom (click it, or press `1`–`8`).
2. **Click a robot** to install the armed gadget on it.
3. Guide the required number of robots into the **charging portal** before time
   runs out.

Each gadget has a limited number of uses, so timing and planning matter.

### Controls

| Action | Input |
| --- | --- |
| Arm gadget | Click rack button / `1`–`8` |
| Install gadget | Click a robot |
| Pan camera | Drag (middle/right mouse), screen edges, `A`/`D` or arrow keys, minimap |
| Pause | `Space` |
| Fast-forward | `F` |
| Emergency self-destruct | `N` |
| Adjust release rate | `+` / `−` |
| Level select / menu | `Esc` |

### Gadgets

| Gadget | Effect |
| --- | --- |
| 🧲 **Magnetic Boots** | Climb vertical surfaces. |
| 🌀 **Hover Fan** | Drift down safely from any height. |
| 🛡️ **Shield Generator** | Stop and project a field that turns other robots around. |
| 🌉 **Bridge Kit** | Build a walkway across gaps. |
| 🦾 **Drill Arm** | Bore a horizontal tunnel through walls. |
| ⛏️ **Tunnel Tool** | Dig diagonally downward. |
| 🔻 **Ground Bore** | Dig straight down. |
| 💥 **Overload Charge** | Self-destruct after a countdown, clearing nearby terrain. |

### Hazards

Toxic coolant pools, crushing machinery, laser cutters, and more — every sector
introduces new dangers. A robot that touches one is lost.

---

## 🛠️ Tech stack

- **TypeScript** (strict) + **Vite 6** — no runtime dependencies; the entire
  game is hand-rolled HTML5 Canvas 2D and Web Audio.
- **Vitest** — headless tests for the deterministic simulation core.
- **GitHub Actions** — CI (type-check, test, build) and automatic deployment to
  GitHub Pages.

## 🚀 Getting started

```bash
npm install      # install dev dependencies
npm run dev      # start the Vite dev server (hot reload)
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build locally
npm test         # run the simulation test suite
```

## 📦 Deployment (GitHub Pages)

This repo ships a ready-to-use Pages workflow at
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). To enable it:

1. Push to the `main` branch.
2. In the repository, go to **Settings → Pages** and set **Source** to
   **GitHub Actions**.

The build uses a **relative base path** (`base: './'` in
[`vite.config.ts`](vite.config.ts)), so it works at a project sub-path
(`https://<user>.github.io/<repo>/`) without any repo-name configuration.

## 🧱 Project structure

```
src/
├── core/                 # Pure, DOM-free simulation (also unit-tested)
│   ├── constants.ts      #   physics/behaviour tunables
│   ├── types.ts          #   shared data model (Robot, SimEnv, gadgets…)
│   ├── mask.ts           #   collision mask (the source of truth for "solid")
│   ├── robot.ts          #   robot factory
│   ├── states.ts         #   per-state behaviour (walk, fall, climb, drill…)
│   ├── simulation.ts     #   per-tick dispatcher + Overload fuse
│   ├── gadgets.ts        #   gadget assignment rules
│   └── __tests__/        #   Vitest suite for the core
├── levels/               # Level definitions (geometry = single source of truth)
├── config/               # Theme palette + gadget display metadata
├── render/               # Canvas rendering (camera, terrain, robots, FX, HUD bits)
├── game/                 # Runtime: state, engine tick, input, audio, buildLevel
├── ui/                   # Shell layout, HUD, and screens (title/select/result)
├── styles/               # Global stylesheet
└── main.ts               # Entry point
```

### Architecture notes

- **The simulation is DOM-free and deterministic.** `src/core` knows nothing
  about canvas, audio, or input — it operates on a `Uint8Array` collision mask
  and records terrain edits/effects for the renderer to mirror. This is what
  makes the headless tests possible.
- **Geometry is authored once.** Each level paints its terrain; the renderer
  rasterises those opaque pixels into the collision mask, so what you see is
  exactly what robots collide with.
- **The renderer is pure presentation.** It reads game state and draws; it never
  mutates simulation logic.

## 📄 License

MIT
