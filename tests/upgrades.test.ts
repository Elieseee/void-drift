import { describe, expect, it } from "vitest";
import { createInitialPlayer } from "../src/game/engine";
import { applyUpgradeToPlayer, pickUpgradeDraft, UPGRADE_CATALOG } from "../src/game/upgrades";

describe("upgrades", () => {
  it("contains 10 unique upgrade definitions across all rarities", () => {
    expect(UPGRADE_CATALOG.length).toBe(10);
    const ids = new Set(UPGRADE_CATALOG.map((u) => u.id));
    expect(ids.size).toBe(10);
    const rarities = new Set(UPGRADE_CATALOG.map((u) => u.rarity));
    expect(rarities.has("common")).toBe(true);
    expect(rarities.has("rare")).toBe(true);
    expect(rarities.has("epic")).toBe(true);
  });

  it("drafts 3 distinct upgrades per level-up", () => {
    const draft = pickUpgradeDraft(() => 0.42, 3);
    expect(draft.length).toBe(3);
    expect(new Set(draft.map((c) => c.id)).size).toBe(3);
  });

  it("applies every upgrade card mutation correctly", () => {
    const base = createInitialPlayer();

    expect(applyUpgradeToPlayer(base, "twin_plasma").multishot).toBe(base.multishot + 1);
    expect(applyUpgradeToPlayer(base, "overclock").fireRate).toBeGreaterThan(base.fireRate);
    expect(applyUpgradeToPlayer(base, "piercing_rail").pierce).toBe(base.pierce + 1);
    expect(applyUpgradeToPlayer(base, "homing_salvo").homingLevel).toBe(1);
    expect(applyUpgradeToPlayer(base, "orbital_aegis").orbitOrbs).toBe(1);
    expect(applyUpgradeToPlayer(base, "phase_thrusters").dashMaxCooldown).toBeLessThan(
      base.dashMaxCooldown,
    );
    expect(applyUpgradeToPlayer(base, "magnetic_core").magnetRange).toBeGreaterThan(
      base.magnetRange,
    );
    expect(applyUpgradeToPlayer(base, "hull_nanobots").maxHp).toBe(base.maxHp + 25);
    expect(applyUpgradeToPlayer(base, "cryo_rounds").cryoLevel).toBe(1);
    expect(applyUpgradeToPlayer(base, "nova_reactor").novaLevel).toBe(1);
  });
});
