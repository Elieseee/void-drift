import type { PlayerState, UpgradeDef, UpgradeId } from "./types";

export const UPGRADE_CATALOG: readonly UpgradeDef[] = [
  {
    id: "twin_plasma",
    name: "Twin Plasma Array",
    rarity: "rare",
    shortTag: "+1 SHOT",
    description: "Adds +1 plasma bolt per volley in a tight tactical fan.",
  },
  {
    id: "overclock",
    name: "Core Overclock",
    rarity: "common",
    shortTag: "+22% ROF",
    description: "Increases primary weapon fire rate by 22%.",
  },
  {
    id: "piercing_rail",
    name: "Piercing Rail",
    rarity: "rare",
    shortTag: "+1 PIERCE",
    description: "Bolts pierce +1 additional enemy and fly 18% faster.",
  },
  {
    id: "homing_salvo",
    name: "Homing Salvo",
    rarity: "epic",
    shortTag: "MISSILES",
    description: "Launches +2 tracking micro-missiles every 2.2 seconds.",
  },
  {
    id: "orbital_aegis",
    name: "Orbital Aegis",
    rarity: "epic",
    shortTag: "+1 ORB",
    description: "Deploys a rotating plasma shield orb that vaporizes bullets & harms foes.",
  },
  {
    id: "phase_thrusters",
    name: "Phase Thrusters",
    rarity: "common",
    shortTag: "MOBILITY",
    description: "Reduces dash cooldown by 22% and boosts top speed by 14%.",
  },
  {
    id: "magnetic_core",
    name: "Magnetic Core",
    rarity: "common",
    shortTag: "+55% PULL",
    description: "Expands XP orb attraction field by 55%.",
  },
  {
    id: "hull_nanobots",
    name: "Hull Nanobots",
    rarity: "common",
    shortTag: "+25 HP",
    description: "Permanently adds +25 max hull integrity and repairs 35 HP.",
  },
  {
    id: "cryo_rounds",
    name: "Cryo Rounds",
    rarity: "rare",
    shortTag: "CHILL",
    description: "Chills enemies (-35% speed for 2.5s) and boosts damage by 15%.",
  },
  {
    id: "nova_reactor",
    name: "Nova Reactor",
    rarity: "epic",
    shortTag: "EMP DASH",
    description: "Dashing unleashes an expanding EMP shockwave damaging nearby enemies.",
  },
];

export function pickUpgradeDraft(
  rng: () => number = Math.random,
  count = 3,
): UpgradeDef[] {
  const pool = [...UPGRADE_CATALOG];
  const picks: UpgradeDef[] = [];
  const target = Math.min(count, pool.length);

  for (let i = 0; i < target; i++) {
    const weights = pool.map((card) =>
      card.rarity === "common" ? 5 : card.rarity === "rare" ? 3 : 2,
    );
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = rng() * total;
    let chosenIdx = 0;
    for (let j = 0; j < weights.length; j++) {
      roll -= weights[j];
      if (roll <= 0) {
        chosenIdx = j;
        break;
      }
    }
    picks.push(pool.splice(chosenIdx, 1)[0]);
  }
  return picks;
}

export function applyUpgradeToPlayer(player: PlayerState, id: UpgradeId): PlayerState {
  const nextCount = (player.appliedUpgrades[id] ?? 0) + 1;
  const appliedUpgrades = { ...player.appliedUpgrades, [id]: nextCount };

  switch (id) {
    case "twin_plasma":
      return { ...player, multishot: Math.min(7, player.multishot + 1), appliedUpgrades };
    case "overclock":
      return { ...player, fireRate: +(player.fireRate * 1.22).toFixed(2), appliedUpgrades };
    case "piercing_rail":
      return {
        ...player,
        pierce: player.pierce + 1,
        bulletSpeed: Math.round(player.bulletSpeed * 1.18),
        appliedUpgrades,
      };
    case "homing_salvo":
      return { ...player, homingLevel: player.homingLevel + 1, appliedUpgrades };
    case "orbital_aegis":
      return { ...player, orbitOrbs: Math.min(6, player.orbitOrbs + 1), appliedUpgrades };
    case "phase_thrusters":
      return {
        ...player,
        dashMaxCooldown: Math.max(0.45, +(player.dashMaxCooldown * 0.78).toFixed(2)),
        speed: Math.round(player.speed * 1.14),
        appliedUpgrades,
      };
    case "magnetic_core":
      return { ...player, magnetRange: Math.round(player.magnetRange * 1.55), appliedUpgrades };
    case "hull_nanobots": {
      const maxHp = player.maxHp + 25;
      return { ...player, maxHp, hp: Math.min(maxHp, player.hp + 35), appliedUpgrades };
    }
    case "cryo_rounds":
      return {
        ...player,
        cryoLevel: player.cryoLevel + 1,
        damage: Math.round(player.damage * 1.15),
        appliedUpgrades,
      };
    case "nova_reactor":
      return { ...player, novaLevel: player.novaLevel + 1, appliedUpgrades };
  }
}
