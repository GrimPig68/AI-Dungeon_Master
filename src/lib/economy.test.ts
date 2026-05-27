import { describe, expect, it } from "vitest";
import {
  addGold,
  buyShopItem,
  enhancementCost,
  goldFromMonsterDefeat,
  itemBuyPrice,
  sellBagItem,
  spendGold,
} from "./economy";
import type { Character, EquipmentItem } from "./types";

const catalogItem: EquipmentItem = {
  id: "shop_1",
  name: "Traveler's Shortblade",
  slot: "weapon",
  statBonuses: { might: 1 },
  rarity: "common",
  buyPrice: 30,
};

const hero: Character = {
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
  gold: 100,
  equipment: {},
  equipmentBag: [
    {
      id: "gear_1",
      name: "Old Blade",
      slot: "weapon",
      statBonuses: { might: 1 },
      rarity: "common",
      sellPrice: 10,
    },
  ],
  isDead: false,
  campaignId: "camp_1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("economy", () => {
  it("adds and spends gold", () => {
    const richer = addGold(hero, 25);
    expect(richer.gold).toBe(125);

    const spent = spendGold(richer, 50);
    expect(spent.error).toBeUndefined();
    expect(spent.character.gold).toBe(75);

    const broke = spendGold(spent.character, 999);
    expect(broke.error).toBe("Not enough gold.");
  });

  it("buys and sells equipment", () => {
    const bought = buyShopItem(hero, catalogItem);
    expect(bought.error).toBeUndefined();
    expect(bought.character.gold).toBe(70);
    expect(bought.character.equipmentBag.length).toBe(2);

    const sold = sellBagItem(bought.character, "gear_1");
    expect(sold.error).toBeUndefined();
    expect(sold.goldEarned).toBe(10);
    expect(sold.character.gold).toBe(80);
    expect(sold.character.equipmentBag).toHaveLength(1);
  });

  it("scales monster gold and enhancement costs", () => {
    expect(goldFromMonsterDefeat(3, "boss")).toBeGreaterThan(
      goldFromMonsterDefeat(3, "minion"),
    );
    expect(enhancementCost(catalogItem)).toBeGreaterThan(0);
    expect(itemBuyPrice(catalogItem)).toBe(30);
  });
});
