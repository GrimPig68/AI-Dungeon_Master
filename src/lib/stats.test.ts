import { describe, expect, it } from "vitest";
import {
  applyClassStatBonuses,
  resolveCharacterClass,
} from "./classes";
import { rollStatBlock, sumStats, levelUpStatGain, applyLevelUpStat, STAT_DESCRIPTIONS } from "./stats";

describe("STAT_DESCRIPTIONS", () => {
  it("defines a one-line explanation for every stat", () => {
    const keys: (keyof import("./types").StatBlock)[] = [
      "might",
      "agility",
      "grit",
      "wits",
      "insight",
      "spirit",
    ];

    for (const key of keys) {
      expect(STAT_DESCRIPTIONS[key].length).toBeGreaterThan(10);
    }
  });
});

describe("rollStatBlock", () => {
  it("returns six stats in the teen-friendly range", () => {
    const stats = rollStatBlock(undefined, () => 0.99);
    expect(Object.keys(stats)).toEqual([
      "might",
      "agility",
      "grit",
      "wits",
      "insight",
      "spirit",
    ]);
    expect(sumStats(stats)).toBeGreaterThanOrEqual(18);
    expect(sumStats(stats)).toBeLessThanOrEqual(108);
  });

  it("applies class bonuses on top of rolled stats", () => {
    const base = rollStatBlock(undefined, () => 0.99);
    const warrior = rollStatBlock("warrior", () => 0.99);

    expect(warrior.might).toBe(Math.min(18, base.might + 2));
    expect(warrior.grit).toBe(Math.min(18, base.grit + 1));
    expect(warrior.wits).toBe(base.wits);
  });
});

describe("resolveCharacterClass", () => {
  it("maps legacy free-text roles to class ids", () => {
    expect(resolveCharacterClass("Scout")).toBe("ranger");
    expect(resolveCharacterClass("Scholar")).toBe("mage");
    expect(resolveCharacterClass("Adventurer")).toBe("warrior");
  });
});

describe("levelUpStatGain", () => {
  it("grants +2 to a class primary stat and +1 elsewhere", () => {
    expect(levelUpStatGain("might", "warrior")).toBe(2);
    expect(levelUpStatGain("wits", "warrior")).toBe(1);
  });
});

describe("applyLevelUpStat", () => {
  it("caps raised stats at 18", () => {
    const next = applyLevelUpStat(
      {
        might: 17,
        agility: 10,
        grit: 10,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
      "might",
      2,
    );

    expect(next.might).toBe(18);
  });
});

describe("applyClassStatBonuses", () => {
  it("caps boosted stats at 18", () => {
    const boosted = applyClassStatBonuses(
      {
        might: 17,
        agility: 10,
        grit: 17,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
      "warrior",
    );

    expect(boosted.might).toBe(18);
    expect(boosted.grit).toBe(18);
  });
});
