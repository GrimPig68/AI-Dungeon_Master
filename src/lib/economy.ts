import {
  enhanceEquippedItem,
  MAX_ENHANCEMENT_LEVEL,
  removeEquipmentFromBag,
} from "./equipment";
import type { Character, EquipmentItem, EquipmentSlot } from "./types";

export const STARTING_GOLD = 0;

export function normalizeGold(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return STARTING_GOLD;
  }

  return Math.max(0, Math.floor(value));
}

export function addGold(character: Character, amount: number): Character {
  if (amount <= 0) {
    return character;
  }

  return {
    ...character,
    gold: character.gold + Math.floor(amount),
    updatedAt: new Date().toISOString(),
  };
}

export function spendGold(
  character: Character,
  amount: number,
): { character: Character; error?: string } {
  const cost = Math.floor(amount);
  if (cost <= 0) {
    return { character };
  }

  if (character.gold < cost) {
    return { character, error: "Not enough gold." };
  }

  return {
    character: {
      ...character,
      gold: character.gold - cost,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function itemBuyPrice(item: EquipmentItem): number {
  if (typeof item.buyPrice === "number" && item.buyPrice > 0) {
    return item.buyPrice;
  }

  switch (item.rarity) {
    case "legendary":
      return 250;
    case "rare":
      return 120;
    case "uncommon":
      return 55;
    default:
      return 25;
  }
}

export function itemSellPrice(item: EquipmentItem): number {
  if (typeof item.sellPrice === "number" && item.sellPrice >= 0) {
    return item.sellPrice;
  }

  return Math.max(5, Math.floor(itemBuyPrice(item) * 0.4));
}

export function enhancementCost(item: EquipmentItem): number {
  const level = item.enhancementLevel ?? 0;
  if (level >= MAX_ENHANCEMENT_LEVEL) {
    return 0;
  }

  const base =
    item.rarity === "legendary"
      ? 80
      : item.rarity === "rare"
        ? 50
        : item.rarity === "uncommon"
          ? 35
          : 20;

  return base + level * 25;
}

export function buyShopItem(
  character: Character,
  catalogItem: EquipmentItem,
): { character: Character; error?: string } {
  const cost = itemBuyPrice(catalogItem);
  const spent = spendGold(character, cost);
  if (spent.error) {
    return spent;
  }

  const purchased: EquipmentItem = {
    ...catalogItem,
    id: `${catalogItem.id}_owned_${Date.now()}`,
    buyPrice: cost,
    sellPrice: itemSellPrice(catalogItem),
  };

  return {
    character: {
      ...spent.character,
      equipmentBag: [...spent.character.equipmentBag, purchased],
    },
  };
}

export function sellBagItem(
  character: Character,
  itemId: string,
): { character: Character; goldEarned: number; error?: string } {
  const removed = removeEquipmentFromBag(character, itemId);
  if (!removed.removed) {
    return { character, goldEarned: 0, error: "Item not found in your bag." };
  }

  const goldEarned = itemSellPrice(removed.removed);

  return {
    character: addGold(removed.character, goldEarned),
    goldEarned,
  };
}

export function payForEnhancement(
  character: Character,
  slot: EquipmentSlot,
): { character: Character; cost: number; error?: string } {
  const item = character.equipment[slot];
  if (!item) {
    return { character, cost: 0, error: "Equip something in that slot first." };
  }

  const cost = enhancementCost(item);
  if (cost <= 0) {
    return { character, cost: 0, error: "That item cannot be enhanced further." };
  }

  const spent = spendGold(character, cost);
  if (spent.error) {
    return { character, cost, error: spent.error };
  }

  const enhanced = enhanceEquippedItem(spent.character, slot);
  if (enhanced.error) {
    return { character, cost, error: enhanced.error };
  }

  return { character: enhanced.character, cost };
}

export function goldFromMonsterDefeat(
  partyLevel: number,
  threat: "minion" | "standard" | "elite" | "boss" = "standard",
): number {
  const level = Math.max(1, Math.floor(partyLevel));
  const base = 8 + level * 4;

  switch (threat) {
    case "minion":
      return Math.max(3, Math.floor(base * 0.5));
    case "elite":
      return Math.floor(base * 1.75);
    case "boss":
      return Math.floor(base * 3);
    default:
      return base;
  }
}

export function goldFromTreasure(partyLevel: number): number {
  const level = Math.max(1, Math.floor(partyLevel));
  return 12 + level * 6;
}
