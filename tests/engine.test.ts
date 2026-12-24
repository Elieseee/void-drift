import { describe, expect, it } from "vitest";
import { createInitialState, getOrbPositions, makeEnemy, startGame, stepGame } from "../src/game/engine";
import type { InputState } from "../src/game/types";
import { applyUpgradeToPlayer } from "../src/game/upgrades";

function makeRng(seed = 123): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function idleInput(aimX = 1200, aimY = 700): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    dash: false,
    fire: false,
    aimWorldX: aimX,
    aimWorldY: aimY,
  };
}

describe("engine", () => {
  it("moves player with smooth inertia and clamps within arena bounds", () => {
    const state = startGame();
    const startX = state.player.x;
    const rng = makeRng(1);

    for (let i = 0; i < 20; i++) {
      stepGame(state, { ...idleInput(), right: true }, 0.016, rng);
    }
    expect(state.player.x).toBeGreaterThan(startX + 40);

    state.player.x = state.worldWidth - 10;
    stepGame(state, { ...idleInput(), right: true }, 0.05, rng);
    expect(state.player.x).toBeLessThanOrEqual(state.worldWidth - state.player.radius - 16);
  });

  it("triggers phase dash with invulnerability and nova reactor shockwave damage", () => {
    const state = startGame();
    const rng = makeRng(2);
    state.player = applyUpgradeToPlayer(state.player, "nova_reactor");
    state.enemies = [makeEnemy(900, "drone", state.player.x + 60, state.player.y, 1)];
    const initialHp = state.enemies[0].hp;

    stepGame(state, { ...idleInput(), right: true, dash: true }, 0.016, rng);
    expect(state.player.dashTimer).toBeGreaterThan(0);
    expect(state.player.invulnTimer).toBeGreaterThan(0);
    expect(state.soundQueue).toContain("dash");
    expect(state.enemies.length === 0 || state.enemies[0].hp < initialHp).toBe(true);
  });

  it("fires multishot piercing plasma bolts and registers hits", () => {
    const state = startGame();
    const rng = makeRng(3);
    state.player = applyUpgradeToPlayer(state.player, "twin_plasma");
    state.player = applyUpgradeToPlayer(state.player, "piercing_rail");
    state.enemies = [
      makeEnemy(501, "drone", state.player.x + 120, state.player.y, 1),
      makeEnemy(502, "drone", state.player.x + 155, state.player.y, 1),
    ];

    stepGame(state, { ...idleInput(state.player.x + 200, state.player.y), fire: true }, 0.016, rng);
    expect(state.projectiles.length).toBeGreaterThanOrEqual(2);
    expect(state.projectiles[0].pierceLeft).toBe(1);

    for (let i = 0; i < 35; i++) {
      stepGame(state, idleInput(state.player.x + 200, state.player.y), 0.016, rng);
    }
    expect(state.stats.damageDealt).toBeGreaterThan(0);
  });

  it("spawns orbital aegis orbs that intercept enemy projectiles", () => {
    const state = startGame();
    const rng = makeRng(4);
    state.player = applyUpgradeToPlayer(state.player, "orbital_aegis");
    state.enemies = [];
    const orbs = getOrbPositions(state.player);
    expect(orbs.length).toBe(1);

    state.projectiles.push({
      id: 777,
      x: orbs[0].x,
      y: orbs[0].y,
      vx: 0,
      vy: 0,
      radius: 5,
      damage: 15,
      friendly: false,
      homing: false,
      cryo: false,
      crit: false,
      pierceLeft: 0,
      hitIds: [],
      life: 2,
    });

    stepGame(state, idleInput(), 0.016, rng);
    expect(state.projectiles.some((p) => p.id === 777)).toBe(false);
    expect(state.player.hp).toBe(100);
  });

  it("launches homing missiles when upgraded", () => {
    const state = startGame();
    const rng = makeRng(5);
    state.player = applyUpgradeToPlayer(state.player, "homing_salvo");
    state.player.homingCooldown = 0.01;
    state.enemies = [makeEnemy(888, "drone", state.player.x + 250, state.player.y + 80, 1)];

    stepGame(state, idleInput(), 0.02, rng);
    expect(state.projectiles.some((p) => p.homing)).toBe(true);
  });

  it("transitions to gameover when player HP reaches zero", () => {
    const state = startGame();
    const rng = makeRng(6);
    state.player.hp = 10;
    state.player.invulnTimer = 0;
    state.enemies = [makeEnemy(999, "drone", state.player.x + 5, state.player.y, 1)];

    stepGame(state, idleInput(), 0.016, rng);
    expect(state.phase).toBe("gameover");
    expect(state.player.hp).toBe(0);
    expect(state.soundQueue).toContain("gameover");
  });

  it("animates ambient patrol enemies while in menu phase", () => {
    const state = createInitialState("menu");
    const firstX = state.enemies[0].x;
    stepGame(state, idleInput(), 0.05, makeRng(9));
    expect(state.phase).toBe("menu");
    expect(state.enemies[0].x).not.toBe(firstX);
  });
});
