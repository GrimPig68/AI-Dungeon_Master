import { describe, expect, it } from "vitest";
import {
  applyDamage,
  applyHealing,
  applyLevelUpHp,
  CLASS_BASE_HP,
  CLASS_HP_PER_LEVEL,
  maxHpForCharacter,
} from "./hit-points";

describe("maxHpForCharacter", () => {
  const stats = {
    might: 14,
    agility: 12,
    grit: 14,
    wits: 10,
    insight: 10,
    spirit: 10,
  };

  it("uses class base HP and per-level gains", () => {
    expect(maxHpForCharacter("warrior", 1, stats)).toBe(
      CLASS_BASE_HP.warrior + 2,
    );
    expect(maxHpForCharacter("mage", 1, stats)).toBe(CLASS_BASE_HP.mage + 2);
    expect(maxHpForCharacter("warrior", 3, stats)).toBe(
      CLASS_BASE_HP.warrior + 2 * CLASS_HP_PER_LEVEL.warrior + 2,
    );
  });

  it("applies damage and healing safely", () => {
    expect(applyDamage(8, 3)).toEqual({ currentHp: 5, isDead: false });
    expect(applyDamage(2, 5)).toEqual({ currentHp: 0, isDead: true });
    expect(applyHealing(5, 10, 4)).toBe(9);
    expect(applyHealing(9, 10, 5)).toBe(10);
  });

  it("fully heals on level up", () => {
    expect(applyLevelUpHp(4, 16, "warrior")).toEqual({
      currentHp: 20,
      maxHp: 20,
    });
  });
});
