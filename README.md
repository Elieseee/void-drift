# Void Drift

[![CI & Pages](https://github.com/Elieseee/void-drift/actions/workflows/ci.yml/badge.svg)](https://github.com/Elieseee/void-drift/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/play-live-22d3ee?logo=githubpages&logoColor=white)](https://elieseee.github.io/void-drift/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Void Drift** is a 60 FPS tactical orbital roguelite built with a **decoupled, deterministic TypeScript game engine**, high-DPI HTML5 Canvas rendering, and **procedural Web Audio API synthesis** (zero external audio files).

**[Play Live in Your Browser](https://elieseee.github.io/void-drift/)**

![Void Drift live gameplay screenshot](docs/screenshots/void-drift-gameplay.png)

---

## Key Features

- **Pure 60 Hz Simulation Core** — Zero DOM or Web Audio dependencies inside `src/game/engine.ts` and `src/game/upgrades.ts`, enabling deterministic Vitest unit testing with injectable RNG.
- **Responsive Ship Physics** — Inertial thrusters, cursor-lead camera tracking, trauma screen shake, hitstop impact freeze-frames, and **Phase Dash** with invulnerability frames + ghost afterimages.
- **5 Enemy Archetypes & Boss Fights** — Swarming *Drones*, laser-telegraphing *Interceptors*, 4-way rotating *Turrets*, splitting *Splitters*, and the **Void Dreadnought** boss every 5 waves.
- **10 Stackable Upgrade Cards** — Level up by collecting magnetic XP orbs and draft from `Common`, `Rare`, and `Epic` cards (*Twin Plasma*, *Piercing Rail*, *Homing Salvo*, *Orbital Aegis*, *Cryo Rounds*, *Nova Reactor*, and more).
- **Procedural Web Audio Engine** — Real-time oscillator synthesis for plasma bolts, hits, explosions, dash sweeps, pentatonic XP chimes, level-up chords, and boss klaxons.
- **Persistent Progress** — Automatic local high-score, best-wave, and mute preference persistence via `localStorage`.

---

## Controls

| Key | Action |
|---|---|
| `WASD` / `Arrow Keys` | Thrust & maneuver |
| `Mouse` | Aim reticle |
| `Left Click` / `F` | Manual fire / Toggle auto-fire (on by default) |
| `Space` / `Shift` | Phase Dash (invulnerability + EMP if upgraded) |
| `1` / `2` / `3` | Pick upgrade card on level-up |
| `M` | Mute / Unmute audio |
| `Esc` | Pause / Resume |

---

## Architecture

```text
src/game/
├── types.ts      # Strict TypeScript interfaces for entities, upgrades, waves & audio cues
├── upgrades.ts   # 10 weighted rarity upgrade cards & pure stat mutators
├── engine.ts     # Pure deterministic simulation loop, wave director & boss logic
├── audio.ts      # Procedural Web Audio API synthesizer (zero asset files)
├── renderer.ts   # High-DPI Canvas 2D renderer, parallax starfield & additive particles
└── storage.ts    # Safe localStorage high-score & mute persistence
```

---

## Local Development

```bash
git clone https://github.com/Elieseee/void-drift.git
cd void-drift
npm install
npm run dev
```

Verify locally:

```bash
npm run typecheck
npm test
npm run build
```

## License

Released under the [MIT License](LICENSE).
