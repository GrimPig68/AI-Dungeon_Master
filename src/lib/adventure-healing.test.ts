import { describe, expect, it } from "vitest";
import { buildActionRollResult } from "./combat-resolve";
import {
  computeRestHealAmount,
  isRestOrHealAction,
  needsRestHealRoll,
} from "./adventure-healing";
import type { Character } from "./types";

const hero: Character = {
  id: "hero_1",
  playerId: "player_1",
  playerName: "Alex",
  characterName: "Mira",
  characterClass: "healer",
  level: 2,
  experience: 0,
  stats: {
    might: 10,
    agility: 10,
    grit: 10,
    wits: 10,
    insight: 10,
    spirit: 14,
  },
  currentHp: 6,
  maxHp: 16,
  inventory: [],
  gold: 0,
  equipment: {},
  equipmentBag: [],
  isDead: false,
  campaignId: "camp_1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("adventure healing", () => {
  it("detects rest and heal actions", () => {
    expect(isRestOrHealAction("We camp for the night")).toBe(true);
    expect(isRestOrHealAction("I bandage my wounds")).toBe(true);
    expect(isRestOrHealAction("I attack the guard")).toBe(false);
  });

  it("requires a roll only when the hero is below max HP", () => {
    expect(needsRestHealRoll("We rest here", 6, 16)).toBe(true);
    expect(needsRestHealRoll("We rest here", 16, 16)).toBe(false);
  });

  it("restores more HP during safe rests", () => {
    const safeHeal = computeRestHealAmount(hero, "We rest in the clearing", {
      activeThreatCount: 0,
    });
    const riskyHeal = computeRestHealAmount(hero, "I catch my breath", {
      activeThreatCount: 2,
    });

    expect(safeHeal).toBeGreaterThan(riskyHeal);
    expect(safeHeal).toBeLessThanOrEqual(10);
  });

  it("uses roll outcomes for risky recovery", () => {
    const success = buildActionRollResult("I heal my wounds", 15, hero.stats, 12);
    const fail = buildActionRollResult("I heal my wounds", 4, hero.stats, 12);

    const successHeal = computeRestHealAmount(hero, "I heal my wounds", {
      activeThreatCount: 1,
      rollResult: success,
    });
    const failHeal = computeRestHealAmount(hero, "I heal my wounds", {
      activeThreatCount: 1,
      rollResult: fail,
    });

    expect(successHeal).toBeGreaterThan(failHeal);
  });

  it("can fully restore HP on a critical success", () => {
    const critical = buildActionRollResult("We rest", 20, hero.stats, 12);
    const healed = computeRestHealAmount(hero, "We rest", {
      activeThreatCount: 0,
      rollResult: critical,
    });

    expect(healed).toBe(10);
  });
});
