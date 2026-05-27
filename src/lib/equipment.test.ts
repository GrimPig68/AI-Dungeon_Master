import { describe, expect, it } from "vitest";
import {
  enhanceEquippedItem,
  equipItem,
  getEffectiveStats,
  itemStatBonuses,
  MAX_ENHANCEMENT_LEVEL,
} from "./equipment";
import type { Character, EquipmentItem } from "./types";

const baseCharacter: Character = {
  id: "hero_1",
  playerId: "player_1",
  playerName: "Alex",
  characterName: "Mira",
  characterClass: "warrior",
  level: 2,
  experience: 0,
  stats: {
    might: 14,
    agility: 12,
    grit: 12,
    wits: 10,
    insight: 10,
    spirit: 10,
  },
  currentHp: 12,
  maxHp: 16,
  inventory: [],
  gold: 50,
  equipment: {},
  equipmentBag: [],
  isDead: false,
  campaignId: "camp_1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const saber: EquipmentItem = {
  id: "gear_1",
  name: "Bronze Edge Saber",
  slot: "weapon",
  statBonuses: { might: 2 },
  rarity: "common",
  enhancementLevel: 0,
};

describe("equipment", () => {
  it("equips items from bag and swaps displaced gear", () => {
    const withBag = {
      ...baseCharacter,
      equipmentBag: [saber],
      equipment: {
        weapon: {
          ...saber,
          id: "gear_old",
          name: "Rusty Knife",
          statBonuses: { might: 1 },
        },
      },
    };

    const result = equipItem(withBag, saber.id);
    expect(result.error).toBeUndefined();
    expect(result.character.equipment.weapon?.name).toBe("Bronze Edge Saber");
    expect(result.character.equipmentBag.some((item) => item.name === "Rusty Knife")).toBe(
      true,
    );
  });

  it("adds equipment bonuses to effective stats", () => {
    const hero = {
      ...baseCharacter,
      equipment: { weapon: saber },
    };

    expect(getEffectiveStats(hero).might).toBe(16);
    expect(getEffectiveStats(baseCharacter).might).toBe(14);
  });

  it("adds enhancement bonus to primary stat", () => {
    const enhanced = {
      ...saber,
      enhancementLevel: 2,
    };

    expect(itemStatBonuses(enhanced).might).toBe(4);
  });

  it("caps enhancement level", () => {
    const hero = {
      ...baseCharacter,
      equipment: {
        weapon: { ...saber, enhancementLevel: MAX_ENHANCEMENT_LEVEL },
      },
    };

    const result = enhanceEquippedItem(hero, "weapon");
    expect(result.error).toContain("fully enhanced");
  });
});
