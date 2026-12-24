# Contributing to Void Drift

## Local Development

```bash
git clone https://github.com/Elieseee/void-drift.git
cd void-drift
npm install
npm run dev
```

## Checks

Run before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
```

## Architecture Guidelines

- Keep all simulation math, physics, wave spawning, and upgrade mutations inside `src/game/engine.ts` and `src/game/upgrades.ts` with zero DOM or Web Audio dependencies.
- Emit sound events via `state.soundQueue` so audio remains decoupled from the simulation loop.
- Use injectable RNG functions (`stepGame(state, input, dt, rng)`) for deterministic unit testing.
