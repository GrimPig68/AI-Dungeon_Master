import { describe, expect, it } from "vitest";
import { pickDefaultHeroId } from "@/lib/hero-linking";
import type { Character } from "@/lib/types";

function makeHero(id: string, updatedAt: string): Character {
  return {
    id,
    playerId: "player_1",
    playerName: "Jordan",
    characterName: id,
    characterClass: "warrior",
    level: 1,
    experience: 0,
    currentHp: 10,
    maxHp: 10,
    gold: 0,
    inventory: [],
    equipment: {},
    equipmentBag: [],
    isDead: false,
    campaignId: null,
    stats: {
      might: 10,
      agility: 10,
      grit: 10,
      wits: 10,
      insight: 10,
      spirit: 10,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt,
  };
}

describe("pickDefaultHeroId", () => {
  it("returns empty when there are no heroes", () => {
    expect(pickDefaultHeroId([])).toBe("");
  });

  it("prefers a valid preferred id", () => {
    const heroes = [
      makeHero("older", "2026-01-01T00:00:00.000Z"),
      makeHero("newer", "2026-02-01T00:00:00.000Z"),
    ];
    expect(pickDefaultHeroId(heroes, "older")).toBe("older");
  });

  it("uses the most recently updated hero when preferred id is missing", () => {
    const heroes = [
      makeHero("older", "2026-01-01T00:00:00.000Z"),
      makeHero("newer", "2026-02-01T00:00:00.000Z"),
    ];
    expect(pickDefaultHeroId(heroes)).toBe("newer");
  });
});
