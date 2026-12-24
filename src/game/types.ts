export type GamePhase = "menu" | "playing" | "paused" | "levelup" | "gameover";

export type EnemyKind = "drone" | "interceptor" | "turret" | "splitter" | "boss";

export type UpgradeRarity = "common" | "rare" | "epic";

export type UpgradeId =
  | "twin_plasma"
  | "overclock"
  | "piercing_rail"
  | "homing_salvo"
  | "orbital_aegis"
  | "phase_thrusters"
  | "magnetic_core"
  | "hull_nanobots"
  | "cryo_rounds"
  | "nova_reactor";

export type SoundCue =
  | "shoot"
  | "hit"
  | "kill"
  | "dash"
  | "xp"
  | "levelup"
  | "hurt"
  | "boss"
  | "gameover";

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  rarity: UpgradeRarity;
  shortTag: string;
  description: string;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  dash: boolean;
  fire: boolean;
  aimWorldX: number;
  aimWorldY: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  fireRate: number;
  fireCooldown: number;
  damage: number;
  bulletSpeed: number;
  multishot: number;
  pierce: number;
  cryoLevel: number;
  homingLevel: number;
  homingCooldown: number;
  orbitOrbs: number;
  orbitAngle: number;
  novaLevel: number;
  magnetRange: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  xp: number;
  xpToNext: number;
  level: number;
  autoFire: boolean;
  afterimages: Array<{ x: number; y: number; angle: number; alpha: number }>;
  appliedUpgrades: Partial<Record<UpgradeId, number>>;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  friendly: boolean;
  homing: boolean;
  cryo: boolean;
  crit: boolean;
  pierceLeft: number;
  hitIds: number[];
  life: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  scoreValue: number;
  xpValue: number;
  contactDamage: number;
  shootTimer: number;
  telegraphTimer: number;
  telegraphAngle: number;
  hitFlash: number;
  chillTimer: number;
  phaseOffset: number;
}

export interface XpOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  crit: boolean;
}

export interface RunStats {
  score: number;
  kills: number;
  damageDealt: number;
  peakCombo: number;
  timeSurvived: number;
  wave: number;
}

export interface GameState {
  phase: GamePhase;
  worldWidth: number;
  worldHeight: number;
  player: PlayerState;
  enemies: Enemy[];
  projectiles: Projectile[];
  orbs: XpOrb[];
  particles: Particle[];
  shockwaves: Shockwave[];
  floatingTexts: FloatingText[];
  upgradeChoices: UpgradeDef[];
  wave: number;
  waveTimer: number;
  spawnTimer: number;
  bossSpawnedForWave: number;
  enemiesToSpawn: number;
  combo: number;
  comboTimer: number;
  shake: number;
  hitstop: number;
  nextId: number;
  stats: RunStats;
  soundQueue: SoundCue[];
}

export interface HighScoreData {
  bestScore: number;
  bestWave: number;
  muted: boolean;
}
