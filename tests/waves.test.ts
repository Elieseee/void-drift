import { describe, expect, it } from "vitest";
import { makeEnemy, selectUpgrade, startGame, stepGame } from "../src/game/engine";
import type { InputState } from "../src/game/types";

const idle: InputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  dash: false,
  fire: false,
  aimWorldX: 1200,
  aimWorldY: 700,
};

describe("waves & progression", () => {
  it("advances wave number once all enemies are cleared", () => {
    const state = startGame();
    state.enemies = [];
    state.enemiesToSpawn = 0;

    stepGame(state, idle, 0.016, () => 0.5);
    expect(state.wave).toBe(2);
    expect(state.enemiesToSpawn).toBeGreaterThan(8);
  });

  it("spawns a Void Dreadnought boss on wave 5", () => {
    const state = startGame();
    state.wave = 5;
    state.enemies = [];
    state.enemiesToSpawn = 4;

    stepGame(state, idle, 0.016, () => 0.5);
    expect(state.enemies.some((e) => e.kind === "boss")).toBe(true);
    expect(state.soundQueue).toContain("boss");
  });

  it("splits splitter enemies into 3 mini-drones upon destruction", () => {
    const state = startGame();
    const splitter = makeEnemy(10, "splitter", state.player.x + 80, state.player.y, 2);
    splitter.hp = 5;
    state.enemies = [splitter];
    state.enemiesToSpawn = 0;
    state.player.autoFire = true;
    state.player.fireCooldown = 0;

    stepGame(
      state,
      { ...idle, aimWorldX: splitter.x, aimWorldY: splitter.y, fire: true },
      0.016,
      () => 0.5,
    );
    state.player.autoFire = false;
    for (let i = 0; i < 15; i++) {
      stepGame(state, { ...idle, aimWorldX: splitter.x, aimWorldY: splitter.y }, 0.016, () => 0.5);
    }

    expect(state.enemies.filter((e) => e.kind === "drone").length).toBe(3);
  });

  it("triggers level-up draft and resumes gameplay after selecting an upgrade", () => {
    const state = startGame();
    state.enemies = [];
    state.player.xp = state.player.xpToNext - 1;
    state.orbs.push({
      id: 400,
      x: state.player.x,
      y: state.player.y,
      vx: 0,
      vy: 0,
      value: 10,
      life: 5,
    });

    stepGame(state, idle, 0.016, () => 0.3);
    expect(state.phase).toBe("levelup");
    expect(state.upgradeChoices.length).toBe(3);

    const chosen = state.upgradeChoices[0].id;
    selectUpgrade(state, chosen, () => 0.3);
    expect(state.phase).toBe("playing");
    expect(state.player.appliedUpgrades[chosen]).toBe(1);
  });

  it("decays combo back to x1.0 after inactivity", () => {
    const state = startGame();
    state.combo = 4.2;
    state.comboTimer = 0.02;
    state.enemies = [];

    stepGame(state, idle, 0.05, () => 0.5);
    expect(state.combo).toBe(1);
  });
});
