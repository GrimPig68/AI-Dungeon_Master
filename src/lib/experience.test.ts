import { describe, expect, it } from "vitest";
import type { ActionRollResult } from "./combat-resolve";
import {
  applyExperienceGain,
  BASE_ACTION_XP,
  experienceProgress,
  isReadyToLevelUp,
  normalizeExperience,
  xpAwardForAction,
  xpToNextLevel,
} from "./experience";

describe("xpToNextLevel", () => {
  it("scales by 100 per current level", () => {
    expect(xpToNextLevel(1)).toBe(100);
    expect(xpToNextLevel(2)).toBe(200);
    expect(xpToNextLevel(5)).toBe(500);
  });
});

describe("normalizeExperience", () => {
  it("defaults invalid values to zero", () => {
    expect(normalizeExperience(undefined)).toBe(0);
    expect(normalizeExperience(-5)).toBe(0);
    expect(normalizeExperience(42.9)).toBe(42);
  });
});

describe("xpAwardForAction", () => {
  it("awards base XP for non-roll actions", () => {
    expect(xpAwardForAction(null)).toBe(BASE_ACTION_XP);
  });

  it("adds roll outcome bonuses", () => {
    const partial: ActionRollResult = {
      d20: 10,
      modifier: 0,
      total: 10,
      statLabel: "Might",
      summary: "test",
      outcomeLabel: "Partial",
      outcomeMeaning: "Mixed.",
    };
    const critical: ActionRollResult = {
      ...partial,
      outcomeLabel: "Critical success",
    };

    expect(xpAwardForAction(partial)).toBe(BASE_ACTION_XP + 5);
    expect(xpAwardForAction(critical)).toBe(BASE_ACTION_XP + 20);
  });
});

describe("applyExperienceGain", () => {
  it("marks a hero ready to level up at the threshold", () => {
    const result = applyExperienceGain(1, 80, 20);
    expect(result.experience).toBe(100);
    expect(result.readyToLevelUp).toBe(true);
    expect(isReadyToLevelUp({ level: 1, experience: result.experience })).toBe(true);
  });
});

describe("experienceProgress", () => {
  it("caps the bar at 100 percent when over threshold", () => {
    expect(experienceProgress(1, 150)).toEqual({
      current: 100,
      needed: 100,
      percent: 100,
    });
  });
});
