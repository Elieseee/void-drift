import type {
  Enemy,
  EnemyKind,
  GameState,
  InputState,
  PlayerState,
  Projectile,
  SoundCue,
  UpgradeId,
} from "./types";
import { applyUpgradeToPlayer, pickUpgradeDraft } from "./upgrades";

export const WORLD_WIDTH = 2200;
export const WORLD_HEIGHT = 1400;
const MAX_PARTICLES = 220;
const MAX_FLOATING_TEXTS = 30;
const ORBIT_RADIUS = 62;
const COMBO_DECAY_SEC = 4.2;

export function createInitialPlayer(): PlayerState {
  return {
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 15,
    hp: 100,
    maxHp: 100,
    speed: 350,
    fireRate: 5.5,
    fireCooldown: 0,
    damage: 18,
    bulletSpeed: 760,
    multishot: 1,
    pierce: 0,
    cryoLevel: 0,
    homingLevel: 0,
    homingCooldown: 1.5,
    orbitOrbs: 0,
    orbitAngle: 0,
    novaLevel: 0,
    magnetRange: 135,
    dashCooldown: 0,
    dashMaxCooldown: 1.6,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    invulnTimer: 0,
    xp: 0,
    xpToNext: 45,
    level: 1,
    autoFire: true,
    afterimages: [],
    appliedUpgrades: {},
  };
}

export function createInitialState(phase: GameState["phase"] = "menu"): GameState {
  const state: GameState = {
    phase,
    worldWidth: WORLD_WIDTH,
    worldHeight: WORLD_HEIGHT,
    player: createInitialPlayer(),
    enemies: [],
    projectiles: [],
    orbs: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    upgradeChoices: [],
    wave: 1,
    waveTimer: 0,
    spawnTimer: 0.4,
    bossSpawnedForWave: 0,
    enemiesToSpawn: 9,
    combo: 1,
    comboTimer: 0,
    shake: 0,
    hitstop: 0,
    nextId: 1,
    stats: {
      score: 0,
      kills: 0,
      damageDealt: 0,
      peakCombo: 1,
      timeSurvived: 0,
      wave: 1,
    },
    soundQueue: [],
  };

  // Seed a lively initial cluster for instant engagement
  if (phase === "playing" || phase === "menu") {
    for (let i = 0; i < (phase === "menu" ? 8 : 5); i++) {
      const ang = (i / (phase === "menu" ? 8 : 5)) * Math.PI * 2;
      const dist = phase === "menu" ? 320 + (i % 2) * 90 : 420;
      const kind: EnemyKind = phase === "menu" && i % 3 === 0 ? "interceptor" : "drone";
      state.enemies.push(
        makeEnemy(
          state.nextId++,
          kind,
          WORLD_WIDTH / 2 + Math.cos(ang) * dist,
          WORLD_HEIGHT / 2 + Math.sin(ang) * dist,
          1,
        ),
      );
    }
  }

  return state;
}

export function makeEnemy(
  id: number,
  kind: EnemyKind,
  x: number,
  y: number,
  wave: number,
): Enemy {
  const scale = 1 + (wave - 1) * 0.16;
  const clampedX = Math.max(40, Math.min(WORLD_WIDTH - 40, x));
  const clampedY = Math.max(40, Math.min(WORLD_HEIGHT - 40, y));

  switch (kind) {
    case "drone":
      return {
        id,
        kind,
        x: clampedX,
        y: clampedY,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: 13,
        hp: Math.round(28 * scale),
        maxHp: Math.round(28 * scale),
        speed: 145 + Math.min(85, wave * 8),
        scoreValue: 100,
        xpValue: 10,
        contactDamage: 12,
        shootTimer: 99,
        telegraphTimer: 0,
        telegraphAngle: 0,
        hitFlash: 0,
        chillTimer: 0,
        phaseOffset: id * 1.7,
      };
    case "interceptor":
      return {
        id,
        kind,
        x: clampedX,
        y: clampedY,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: 16,
        hp: Math.round(52 * scale),
        maxHp: Math.round(52 * scale),
        speed: 118,
        scoreValue: 220,
        xpValue: 18,
        contactDamage: 14,
        shootTimer: 2.2,
        telegraphTimer: 0,
        telegraphAngle: 0,
        hitFlash: 0,
        chillTimer: 0,
        phaseOffset: id * 2.1,
      };
    case "turret":
      return {
        id,
        kind,
        x: clampedX,
        y: clampedY,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: 22,
        hp: Math.round(105 * scale),
        maxHp: Math.round(105 * scale),
        speed: 32,
        scoreValue: 320,
        xpValue: 26,
        contactDamage: 18,
        shootTimer: 1.8,
        telegraphTimer: 0,
        telegraphAngle: 0,
        hitFlash: 0,
        chillTimer: 0,
        phaseOffset: id * 0.9,
      };
    case "splitter":
      return {
        id,
        kind,
        x: clampedX,
        y: clampedY,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: 20,
        hp: Math.round(78 * scale),
        maxHp: Math.round(78 * scale),
        speed: 96,
        scoreValue: 260,
        xpValue: 20,
        contactDamage: 15,
        shootTimer: 99,
        telegraphTimer: 0,
        telegraphAngle: 0,
        hitFlash: 0,
        chillTimer: 0,
        phaseOffset: id * 1.3,
      };
    case "boss":
      return {
        id,
        kind,
        x: clampedX,
        y: clampedY,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: 48,
        hp: Math.round(880 * (1 + Math.max(0, wave - 5) * 0.14)),
        maxHp: Math.round(880 * (1 + Math.max(0, wave - 5) * 0.14)),
        speed: 78,
        scoreValue: 2500,
        xpValue: 110,
        contactDamage: 26,
        shootTimer: 1.2,
        telegraphTimer: 0,
        telegraphAngle: 0,
        hitFlash: 0,
        chillTimer: 0,
        phaseOffset: 0,
      };
  }
}

export function getOrbPositions(player: PlayerState): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < player.orbitOrbs; i++) {
    const a = player.orbitAngle + (i / player.orbitOrbs) * Math.PI * 2;
    out.push({ x: player.x + Math.cos(a) * ORBIT_RADIUS, y: player.y + Math.sin(a) * ORBIT_RADIUS });
  }
  return out;
}

function emitSound(state: GameState, cue: SoundCue): void {
  if (state.soundQueue.length < 16) {
    state.soundQueue.push(cue);
  }
}

function spawnParticles(
  state: GameState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed: number,
  rng: () => number,
): void {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const ang = rng() * Math.PI * 2;
    const spd = speed * (0.35 + rng() * 0.75);
    const maxLife = 0.22 + rng() * 0.34;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 2 + rng() * 3.5,
      color,
      alpha: 1,
      life: maxLife,
      maxLife,
    });
  }
}

function spawnShockwave(
  state: GameState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
): void {
  state.shockwaves.push({
    x,
    y,
    radius: 8,
    maxRadius,
    color,
    life: 0.36,
    maxLife: 0.36,
  });
}

function spawnFloatingText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color: string,
  crit = false,
): void {
  if (state.floatingTexts.length >= MAX_FLOATING_TEXTS) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    x,
    y,
    vy: crit ? -68 : -46,
    text,
    color,
    life: crit ? 0.78 : 0.56,
    maxLife: crit ? 0.78 : 0.56,
    crit,
  });
}

function pickSpawnPosition(state: GameState, rng: () => number): { x: number; y: number } {
  const angle = rng() * Math.PI * 2;
  const dist = 520 + rng() * 200;
  return {
    x: Math.max(50, Math.min(WORLD_WIDTH - 50, state.player.x + Math.cos(angle) * dist)),
    y: Math.max(50, Math.min(WORLD_HEIGHT - 50, state.player.y + Math.sin(angle) * dist)),
  };
}

function pickEnemyKind(wave: number, rng: () => number): EnemyKind {
  const roll = rng();
  if (wave === 1) return roll < 0.78 ? "drone" : "interceptor";
  if (wave === 2) {
    if (roll < 0.55) return "drone";
    if (roll < 0.85) return "interceptor";
    return "splitter";
  }
  if (roll < 0.38) return "drone";
  if (roll < 0.65) return "interceptor";
  if (roll < 0.84) return "splitter";
  return "turret";
}

function damagePlayer(state: GameState, amount: number, rng: () => number): void {
  const p = state.player;
  if (p.invulnTimer > 0 || p.dashTimer > 0 || state.phase !== "playing") return;
  p.hp = Math.max(0, p.hp - amount);
  p.invulnTimer = 0.75;
  state.shake = Math.min(18, state.shake + 10);
  state.combo = 1;
  state.comboTimer = 0;
  spawnParticles(state, p.x, p.y, "#f43f5e", 14, 240, rng);
  spawnShockwave(state, p.x, p.y, 68, "#f43f5e");
  spawnFloatingText(state, p.x, p.y - 20, `-${amount}`, "#fda4af", true);
  emitSound(state, "hurt");

  if (p.hp <= 0) {
    state.phase = "gameover";
    spawnParticles(state, p.x, p.y, "#22d3ee", 28, 320, rng);
    emitSound(state, "gameover");
  }
}

function damageEnemy(
  state: GameState,
  enemy: Enemy,
  rawDamage: number,
  crit: boolean,
  cryo: boolean,
  rng: () => number,
): boolean {
  const dmg = Math.round(rawDamage);
  enemy.hp -= dmg;
  enemy.hitFlash = 0.1;
  if (cryo) enemy.chillTimer = 2.5;
  state.stats.damageDealt += dmg;

  spawnFloatingText(
    state,
    enemy.x + (rng() - 0.5) * 14,
    enemy.y - enemy.radius,
    `${dmg}${crit ? "!" : ""}`,
    crit ? "#facc15" : cryo ? "#67e8f9" : "#f8fafc",
    crit,
  );

  if (enemy.hp > 0) {
    emitSound(state, "hit");
    spawnParticles(state, enemy.x, enemy.y, crit ? "#facc15" : "#38bdf8", 4, 140, rng);
    return false;
  }

  // Enemy destroyed
  state.stats.kills += 1;
  state.combo = Math.min(8, +(state.combo + 0.2).toFixed(1));
  state.comboTimer = COMBO_DECAY_SEC;
  if (state.combo > state.stats.peakCombo) state.stats.peakCombo = state.combo;
  state.stats.score += Math.round(enemy.scoreValue * state.combo);

  const color =
    enemy.kind === "boss"
      ? "#facc15"
      : enemy.kind === "splitter"
        ? "#fb923c"
        : enemy.kind === "turret"
          ? "#a78bfa"
          : "#f43f5e";

  spawnParticles(state, enemy.x, enemy.y, color, enemy.kind === "boss" ? 38 : 14, 240, rng);
  spawnShockwave(state, enemy.x, enemy.y, enemy.kind === "boss" ? 160 : 52, color);
  state.shake = Math.min(18, state.shake + (enemy.kind === "boss" ? 14 : 3.5));
  if (enemy.kind === "boss") state.hitstop = 0.08;
  emitSound(state, "kill");

  // Drop magnetic XP orbs
  const orbCount = enemy.kind === "boss" ? 10 : enemy.kind === "turret" ? 3 : 1;
  const perOrb = Math.max(4, Math.round(enemy.xpValue / orbCount));
  for (let i = 0; i < orbCount; i++) {
    const a = rng() * Math.PI * 2;
    state.orbs.push({
      id: state.nextId++,
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(a) * (40 + rng() * 65),
      vy: Math.sin(a) * (40 + rng() * 65),
      value: perOrb,
      life: 16,
    });
  }

  // Splitters spawn 3 mini-drones
  if (enemy.kind === "splitter") {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rng() * 0.5;
      const mini = makeEnemy(
        state.nextId++,
        "drone",
        enemy.x + Math.cos(a) * 18,
        enemy.y + Math.sin(a) * 18,
        state.wave,
      );
      mini.radius = 9;
      mini.hp = Math.max(14, Math.round(mini.hp * 0.6));
      mini.maxHp = mini.hp;
      mini.speed = mini.speed * 1.15;
      state.enemies.push(mini);
    }
  }

  return true;
}

export function selectUpgrade(
  state: GameState,
  upgradeId: UpgradeId,
  _rng: () => number = Math.random,
): GameState {
  if (state.phase !== "levelup") return state;
  state.player = applyUpgradeToPlayer(state.player, upgradeId);
  state.upgradeChoices = [];
  state.phase = "playing";
  state.player.invulnTimer = Math.max(state.player.invulnTimer, 0.8);
  spawnShockwave(state, state.player.x, state.player.y, 110, "#22d3ee");
  emitSound(state, "xp");
  return state;
}

export function startGame(): GameState {
  return createInitialState("playing");
}

function stepMenuAmbient(state: GameState, dt: number): void {
  state.player.orbitAngle += dt * 1.8;
  state.player.angle = Math.sin(state.stats.timeSurvived * 0.6) * 0.35 - Math.PI / 2;
  state.stats.timeSurvived += dt;
  for (const enemy of state.enemies) {
    enemy.phaseOffset += dt * 0.45;
    enemy.x = WORLD_WIDTH / 2 + Math.cos(enemy.phaseOffset) * (300 + (enemy.id % 3) * 70);
    enemy.y = WORLD_HEIGHT / 2 + Math.sin(enemy.phaseOffset * 1.1) * (200 + (enemy.id % 2) * 80);
    enemy.angle = enemy.phaseOffset + Math.PI / 2;
  }
}

export function stepGame(
  state: GameState,
  input: InputState,
  rawDt: number,
  rng: () => number = Math.random,
): GameState {
  const dt = Math.max(0, Math.min(0.05, rawDt));
  state.soundQueue = [];

  if (state.phase === "menu") {
    stepMenuAmbient(state, dt);
    return state;
  }
  if (state.phase !== "playing" || dt === 0) {
    return state;
  }

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    state.shake = Math.max(0, state.shake - dt * 26);
    return state;
  }

  const p = state.player;
  state.stats.timeSurvived += dt;
  state.stats.wave = state.wave;
  state.shake = Math.max(0, state.shake - dt * 32);

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  // Player aiming
  p.angle = Math.atan2(input.aimWorldY - p.y, input.aimWorldX - p.x);
  p.orbitAngle += dt * 3.1;
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

  // Movement vector
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mLen = Math.hypot(mx, my);
  if (mLen > 0) {
    mx /= mLen;
    my /= mLen;
  }

  // Phase Dash
  if (input.dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    p.dashTimer = 0.18;
    p.dashCooldown = p.dashMaxCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    if (mLen > 0) {
      p.dashDirX = mx;
      p.dashDirY = my;
    } else {
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
    }
    spawnShockwave(state, p.x, p.y, 48, "#22d3ee");
    emitSound(state, "dash");

    if (p.novaLevel > 0) {
      const novaRadius = 150 + p.novaLevel * 28;
      const novaDmg = 34 + p.novaLevel * 20;
      spawnShockwave(state, p.x, p.y, novaRadius, "#f59e0b");
      spawnParticles(state, p.x, p.y, "#f59e0b", 18, 280, rng);
      for (const e of [...state.enemies]) {
        if (Math.hypot(e.x - p.x, e.y - p.y) <= novaRadius + e.radius) {
          damageEnemy(state, e, novaDmg, true, false, rng);
        }
      }
      state.enemies = state.enemies.filter((e) => e.hp > 0);
    }
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    const dashSpd = p.speed * 2.95;
    p.vx = p.dashDirX * dashSpd;
    p.vy = p.dashDirY * dashSpd;
    p.afterimages.push({ x: p.x, y: p.y, angle: p.angle, alpha: 0.55 });
  } else {
    const accel = 2200;
    p.vx += mx * accel * dt;
    p.vy += my * accel * dt;
    const damp = Math.pow(0.06, dt);
    p.vx *= damp;
    p.vy *= damp;
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > p.speed) {
      p.vx = (p.vx / spd) * p.speed;
      p.vy = (p.vy / spd) * p.speed;
    }
  }

  p.x = Math.max(p.radius + 16, Math.min(WORLD_WIDTH - p.radius - 16, p.x + p.vx * dt));
  p.y = Math.max(p.radius + 16, Math.min(WORLD_HEIGHT - p.radius - 16, p.y + p.vy * dt));

  p.afterimages = p.afterimages
    .map((img) => ({ ...img, alpha: img.alpha - dt * 2.4 }))
    .filter((img) => img.alpha > 0.02);

  // Primary Weapon Fire
  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  if ((input.fire || p.autoFire) && p.fireCooldown <= 0) {
    p.fireCooldown = 1 / p.fireRate;
    const count = p.multishot;
    const spreadStep = 0.095;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spreadStep;
      const a = p.angle + offset;
      const isCrit = rng() < 0.12;
      state.projectiles.push({
        id: state.nextId++,
        x: p.x + Math.cos(a) * (p.radius + 6),
        y: p.y + Math.sin(a) * (p.radius + 6),
        vx: Math.cos(a) * p.bulletSpeed,
        vy: Math.sin(a) * p.bulletSpeed,
        radius: isCrit ? 5.5 : 4,
        damage: isCrit ? p.damage * 2 : p.damage,
        friendly: true,
        homing: false,
        cryo: p.cryoLevel > 0,
        crit: isCrit,
        pierceLeft: p.pierce,
        hitIds: [],
        life: 1.5,
      });
    }
    emitSound(state, "shoot");
  }

  // Homing Micro-Missiles
  if (p.homingLevel > 0) {
    p.homingCooldown -= dt;
    if (p.homingCooldown <= 0 && state.enemies.length > 0) {
      p.homingCooldown = 2.2;
      const missileCount = p.homingLevel * 2;
      for (let i = 0; i < missileCount; i++) {
        const a = p.angle + (i % 2 === 0 ? -0.9 : 0.9) + (rng() - 0.5) * 0.4;
        state.projectiles.push({
          id: state.nextId++,
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 320,
          vy: Math.sin(a) * 320,
          radius: 5,
          damage: p.damage * 1.45,
          friendly: true,
          homing: true,
          cryo: false,
          crit: false,
          pierceLeft: 0,
          hitIds: [],
          life: 3.2,
        });
      }
    }
  }

  // Wave Director
  state.waveTimer += dt;
  const isBossWave = state.wave % 5 === 0;
  if (isBossWave && state.bossSpawnedForWave !== state.wave) {
    state.bossSpawnedForWave = state.wave;
    const pos = pickSpawnPosition(state, rng);
    state.enemies.push(makeEnemy(state.nextId++, "boss", pos.x, pos.y, state.wave));
    emitSound(state, "boss");
    spawnFloatingText(state, p.x, p.y - 46, "VOID DREADNOUGHT!", "#facc15", true);
  }

  if (state.enemiesToSpawn > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = Math.max(0.45, 1.35 - state.wave * 0.08);
      const pos = pickSpawnPosition(state, rng);
      const kind = pickEnemyKind(state.wave, rng);
      state.enemies.push(makeEnemy(state.nextId++, kind, pos.x, pos.y, state.wave));
      state.enemiesToSpawn -= 1;
    }
  } else if (state.enemies.length === 0) {
    state.wave += 1;
    state.waveTimer = 0;
    state.enemiesToSpawn = 8 + state.wave * 3;
    state.spawnTimer = 0.7;
    state.stats.wave = state.wave;
    spawnFloatingText(state, p.x, p.y - 42, `WAVE ${state.wave}`, "#22d3ee", true);
    emitSound(state, "xp");
  }

  // Orbital Aegis Orbs
  const orbPositions = getOrbPositions(p);

  // Update Projectiles
  const survivingProj: Projectile[] = [];
  for (const proj of state.projectiles) {
    proj.life -= dt;
    if (proj.life <= 0) continue;

    if (proj.homing && state.enemies.length > 0) {
      let nearest = state.enemies[0];
      let bestDist = Infinity;
      for (const e of state.enemies) {
        const d = Math.hypot(e.x - proj.x, e.y - proj.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = e;
        }
      }
      const desiredAngle = Math.atan2(nearest.y - proj.y, nearest.x - proj.x);
      const speed = Math.max(460, Math.hypot(proj.vx, proj.vy));
      proj.vx += (Math.cos(desiredAngle) * speed - proj.vx) * Math.min(1, dt * 6.5);
      proj.vy += (Math.sin(desiredAngle) * speed - proj.vy) * Math.min(1, dt * 6.5);
    }

    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    if (proj.x < 0 || proj.x > WORLD_WIDTH || proj.y < 0 || proj.y > WORLD_HEIGHT) continue;

    if (proj.friendly) {
      let consumed = false;
      for (const e of state.enemies) {
        if (e.hp <= 0 || proj.hitIds.includes(e.id)) continue;
        if (Math.hypot(e.x - proj.x, e.y - proj.y) <= e.radius + proj.radius) {
          proj.hitIds.push(e.id);
          damageEnemy(state, e, proj.damage, proj.crit, proj.cryo, rng);
          if (proj.pierceLeft <= 0) {
            consumed = true;
            break;
          }
          proj.pierceLeft -= 1;
        }
      }
      if (!consumed) survivingProj.push(proj);
    } else {
      // Blocked by Orbital Aegis orb?
      const blocked = orbPositions.some((orb) => Math.hypot(orb.x - proj.x, orb.y - proj.y) <= 16);
      if (blocked) {
        spawnParticles(state, proj.x, proj.y, "#22d3ee", 4, 110, rng);
        continue;
      }
      if (Math.hypot(p.x - proj.x, p.y - proj.y) <= p.radius + proj.radius - 2) {
        damagePlayer(state, proj.damage, rng);
        continue;
      }
      survivingProj.push(proj);
    }
  }
  state.projectiles = survivingProj;

  // Update Enemies
  const spawnedExtras: Enemy[] = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speedMult = e.chillTimer > 0 ? 0.65 : 1;
    const desiredAngle = Math.atan2(dy, dx);
    e.angle = desiredAngle;

    if (e.kind === "interceptor") {
      const targetRange = 290;
      const moveFactor = dist > targetRange + 40 ? 1 : dist < targetRange - 50 ? -0.6 : 0;
      const strafeX = -dy / dist;
      const strafeY = dx / dist;
      e.vx = ((dx / dist) * moveFactor + strafeX * 0.55) * e.speed * speedMult;
      e.vy = ((dy / dist) * moveFactor + strafeY * 0.55) * e.speed * speedMult;

      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          state.projectiles.push({
            id: state.nextId++,
            x: e.x + Math.cos(e.telegraphAngle) * (e.radius + 4),
            y: e.y + Math.sin(e.telegraphAngle) * (e.radius + 4),
            vx: Math.cos(e.telegraphAngle) * 440,
            vy: Math.sin(e.telegraphAngle) * 440,
            radius: 5,
            damage: 14,
            friendly: false,
            homing: false,
            cryo: false,
            crit: false,
            pierceLeft: 0,
            hitIds: [],
            life: 2.2,
          });
          e.shootTimer = 2.6;
        }
      } else {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && dist < 560) {
          e.telegraphTimer = 0.65;
          e.telegraphAngle = desiredAngle;
        }
      }
    } else if (e.kind === "turret") {
      e.vx = (dx / dist) * e.speed * speedMult;
      e.vy = (dy / dist) * e.speed * speedMult;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && dist < 640) {
        e.shootTimer = 2.0;
        e.phaseOffset += 0.35;
        for (let k = 0; k < 4; k++) {
          const a = e.phaseOffset + (k / 4) * Math.PI * 2;
          state.projectiles.push({
            id: state.nextId++,
            x: e.x + Math.cos(a) * e.radius,
            y: e.y + Math.sin(a) * e.radius,
            vx: Math.cos(a) * 260,
            vy: Math.sin(a) * 260,
            radius: 5.5,
            damage: 12,
            friendly: false,
            homing: false,
            cryo: false,
            crit: false,
            pierceLeft: 0,
            hitIds: [],
            life: 2.8,
          });
        }
      }
    } else if (e.kind === "boss") {
      e.vx = (dx / dist) * e.speed * speedMult;
      e.vy = (dy / dist) * e.speed * speedMult;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        e.shootTimer = 0.85;
        e.phaseOffset += 0.42;
        const volley = 8;
        for (let k = 0; k < volley; k++) {
          const a = e.phaseOffset + (k / volley) * Math.PI * 2;
          state.projectiles.push({
            id: state.nextId++,
            x: e.x + Math.cos(a) * e.radius,
            y: e.y + Math.sin(a) * e.radius,
            vx: Math.cos(a) * 285,
            vy: Math.sin(a) * 285,
            radius: 6,
            damage: 15,
            friendly: false,
            homing: false,
            cryo: false,
            crit: false,
            pierceLeft: 0,
            hitIds: [],
            life: 3.1,
          });
        }
      }
    } else {
      e.vx = (dx / dist) * e.speed * speedMult;
      e.vy = (dy / dist) * e.speed * speedMult;
    }

    e.x = Math.max(e.radius + 16, Math.min(WORLD_WIDTH - e.radius - 16, e.x + e.vx * dt));
    e.y = Math.max(e.radius + 16, Math.min(WORLD_HEIGHT - e.radius - 16, e.y + e.vy * dt));

    // Orbital shield contact damage
    for (const orb of orbPositions) {
      if (Math.hypot(orb.x - e.x, orb.y - e.y) <= e.radius + 12) {
        damageEnemy(state, e, 24 * dt * 6, false, false, rng);
        break;
      }
    }

    if (e.hp > 0 && Math.hypot(p.x - e.x, p.y - e.y) <= p.radius + e.radius - 3) {
      damagePlayer(state, e.contactDamage, rng);
    }
  }
  state.enemies = [...state.enemies.filter((e) => e.hp > 0), ...spawnedExtras];

  // Update XP Orbs & Level-Up check
  const nextOrbs = [];
  for (const orb of state.orbs) {
    orb.life -= dt;
    if (orb.life <= 0) continue;
    const dx = p.x - orb.x;
    const dy = p.y - orb.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    if (dist <= p.magnetRange) {
      const pull = 520 * (1 - dist / (p.magnetRange * 1.4));
      orb.vx += (dx / dist) * pull * dt * 6;
      orb.vy += (dy / dist) * pull * dt * 6;
    }
    orb.vx *= Math.pow(0.25, dt);
    orb.vy *= Math.pow(0.25, dt);
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;

    if (dist <= p.radius + 12) {
      p.xp += orb.value;
      emitSound(state, "xp");
      if (p.xp >= p.xpToNext && state.phase === "playing") {
        p.xp -= p.xpToNext;
        p.level += 1;
        p.xpToNext = Math.round(p.xpToNext * 1.38 + 18);
        state.upgradeChoices = pickUpgradeDraft(rng, 3);
        state.phase = "levelup";
        emitSound(state, "levelup");
      }
      continue;
    }
    nextOrbs.push(orb);
  }
  state.orbs = nextOrbs;

  // Particles, shockwaves & floating texts
  state.particles = state.particles
    .map((pt) => ({
      ...pt,
      x: pt.x + pt.vx * dt,
      y: pt.y + pt.vy * dt,
      vx: pt.vx * Math.pow(0.18, dt),
      vy: pt.vy * Math.pow(0.18, dt),
      life: pt.life - dt,
      alpha: Math.max(0, (pt.life - dt) / pt.maxLife),
    }))
    .filter((pt) => pt.life > 0);

  state.shockwaves = state.shockwaves
    .map((sw) => {
      const life = sw.life - dt;
      const pct = 1 - Math.max(0, life / sw.maxLife);
      return { ...sw, life, radius: 8 + (sw.maxRadius - 8) * pct };
    })
    .filter((sw) => sw.life > 0);

  state.floatingTexts = state.floatingTexts
    .map((ft) => ({ ...ft, y: ft.y + ft.vy * dt, life: ft.life - dt }))
    .filter((ft) => ft.life > 0);

  return state;
}
