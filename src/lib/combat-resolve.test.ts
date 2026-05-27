import { describe, expect, it } from "vitest";
import { needsActionRoll, resolveActionRoll, buildActionRollPreview, buildActionRollResult } from "./combat-resolve";

describe("needsActionRoll", () => {
  it("detects combat and encounter-clearing actions", () => {
    expect(needsActionRoll("I attack the guard")).toBe(true);
    expect(needsActionRoll("We clear the zombies from the gate")).toBe(true);
    expect(needsActionRoll("I search the room for clues")).toBe(true);
    expect(needsActionRoll("I ask the guide about the route")).toBe(false);
  });
});

describe("resolveActionRoll", () => {
  it("rolls d20 with a stat modifier", () => {
    const result = resolveActionRoll(
      "I attack the enemy",
      {
        might: 16,
        agility: 12,
        grit: 10,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
      () => 0.45,
    );

    expect(result.d20).toBe(10);
    expect(result.modifier).toBe(3);
    expect(result.total).toBe(13);
    expect(result.summary).toBe("d20 (10) +3 Might = 13 — Success");
    expect(result.outcomeLabel).toBe("Success");
  });

  it("uses agility for ranged actions", () => {
    const result = resolveActionRoll(
      "I shoot the guard with my bow",
      {
        might: 10,
        agility: 16,
        grit: 10,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
      () => 0.45,
    );

    expect(result.statLabel).toBe("Agility");
    expect(result.modifier).toBe(3);
  });
});

describe("buildActionRollPreview", () => {
  it("shows readable outcome bands before rolling", () => {
    const preview = buildActionRollPreview("I search the room", {
      might: 10,
      agility: 10,
      grit: 10,
      wits: 10,
      insight: 14,
      spirit: 10,
    });

    expect(preview.statLabel).toBe("Insight");
    expect(preview.modifier).toBe(2);
    expect(preview.bands).toHaveLength(5);
    expect(preview.bands[0]?.label).toBe("Critical fail");
  });
});

describe("buildActionRollResult", () => {
  it("uses a player-provided d20 without rolling again", () => {
    const result = buildActionRollResult(
      "I attack the guard",
      18,
      {
        might: 16,
        agility: 12,
        grit: 10,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
    );

    expect(result.d20).toBe(18);
    expect(result.total).toBe(21);
    expect(result.outcomeLabel).toBe("Strong success");
  });
});
