import { createId } from "./id";
import { equipmentItemFromGrant } from "./equipment";
import { goldFromMonsterDefeat, goldFromTreasure } from "./economy";
import type { EquipmentItem, MonsterThreat } from "./types";
import type { RandomSource } from "./dice";
import { rollDie } from "./dice";

export type EncounterType =
  | "combat"
  | "merchant"
  | "blacksmith"
  | "treasure"
  | "rest";

/** Chance a travel/explore action triggers any random encounter (0–1). */
export const RANDOM_ENCOUNTER_CHANCE = 0.4;

/** d20 thresholds for encounter type when one triggers (must be ascending). */
export const ENCOUNTER_ROLL = {
  combatMax: 11,
  merchantMax: 14,
  blacksmithMax: 17,
  treasureMax: 19,
} as const;

export type RandomEncounter = {
  type: EncounterType;
  title: string;
  description: string;
  enemyName?: string;
  enemyThreat?: MonsterThreat;
  goldReward?: number;
  equipmentDrop?: EquipmentItem;
};

const TRAVEL_PATTERN =
  /\b(travel|journey|explore|venture|trek|hike|march|wander|roam|cross|path|road|trail|forest|ruin|district|harbor|isle|bridge|passage|search the|search for|look for|scout|investigate area|look around|continue|advance|head toward|move toward|enter|go|walk|leave|run|sneak|descend|ascend|follow)\b/i;

export function isTravelOrExploreAction(action: string): boolean {
  return TRAVEL_PATTERN.test(action);
}

export function shouldTriggerRandomEncounter(
  action: string,
  random: RandomSource = Math.random,
  chance = RANDOM_ENCOUNTER_CHANCE,
): boolean {
  if (!isTravelOrExploreAction(action)) {
    return false;
  }

  return random() < chance;
}

const GENERIC_ENEMIES = [
  { name: "Ash Stalker", threat: "standard" as const },
  { name: "Rust Crawler", threat: "minion" as const },
  { name: "Gloom Wisp", threat: "minion" as const },
  { name: "Ironbound Sentinel", threat: "elite" as const },
  { name: "Hollow Marauder", threat: "standard" as const },
  { name: "Storm Jackal", threat: "standard" as const },
];

const TREASURE_FINDS = [
  "Hidden coin pouch",
  "Cracked strongbox",
  "Forgotten supply cache",
  "Gleaming reliquary",
  "Merchant strongbox",
];

const LOOT_WEAPONS = [
  { name: "Bronze Edge Saber", slot: "weapon" as const, statBonuses: { might: 1 } },
  { name: "Whisper Bow", slot: "weapon" as const, statBonuses: { agility: 1 } },
  { name: "Runed Quarterstaff", slot: "weapon" as const, statBonuses: { wits: 1 } },
];

const LOOT_ARMOR = [
  { name: "Patchwork Brigandine", slot: "armor" as const, statBonuses: { grit: 1 } },
  { name: "Scout Leather Vest", slot: "armor" as const, statBonuses: { agility: 1 } },
];

const LOOT_ACCESSORIES = [
  { name: "Signal Compass", slot: "accessory" as const, statBonuses: { insight: 1 } },
  { name: "Spirit Charm", slot: "accessory" as const, statBonuses: { spirit: 1 } },
];

export function rollTreasureDrop(
  partyLevel: number,
  random: RandomSource = Math.random,
): { gold: number; equipment?: EquipmentItem } {
  const gold = goldFromTreasure(partyLevel) + rollDie(6, random) * 2;
  const roll = rollDie(20, random);

  if (roll >= 16) {
    const pool = [...LOOT_WEAPONS, ...LOOT_ARMOR, ...LOOT_ACCESSORIES];
    const pick = pool[Math.floor(random() * pool.length)]!;
    const rarity = roll >= 19 ? "uncommon" : "common";

    return {
      gold,
      equipment: equipmentItemFromGrant({ ...pick, rarity }),
    };
  }

  return { gold };
}

export function rollRandomEncounter(
  partyLevel: number,
  random: RandomSource = Math.random,
): RandomEncounter {
  const roll = rollDie(20, random);

  if (roll <= ENCOUNTER_ROLL.combatMax) {
    const enemy = GENERIC_ENEMIES[Math.floor(random() * GENERIC_ENEMIES.length)]!;
    return {
      type: "combat",
      title: "Sudden ambush",
      description: `A ${enemy.name} blocks the path!`,
      enemyName: enemy.name,
      enemyThreat: enemy.threat,
      goldReward: goldFromMonsterDefeat(partyLevel, enemy.threat),
    };
  }

  if (roll <= ENCOUNTER_ROLL.merchantMax) {
    return {
      type: "merchant",
      title: "Traveling trader",
      description: "A wandering trader waves you over to browse worn but useful gear.",
    };
  }

  if (roll <= ENCOUNTER_ROLL.blacksmithMax) {
    return {
      type: "blacksmith",
      title: "Roadside forge",
      description: "A traveling smith has set up a small forge beside the path.",
    };
  }

  if (roll <= ENCOUNTER_ROLL.treasureMax) {
    const treasure = TREASURE_FINDS[Math.floor(random() * TREASURE_FINDS.length)]!;
    const drop = rollTreasureDrop(partyLevel, random);
    return {
      type: "treasure",
      title: treasure,
      description: `You discover ${treasure.toLowerCase()} tucked away nearby.`,
      goldReward: drop.gold,
      equipmentDrop: drop.equipment,
    };
  }

  return {
    type: "rest",
    title: "Quiet moment",
    description: "The path opens to a safe alcove where you can catch your breath.",
  };
}

function shopItem(
  partial: Omit<EquipmentItem, "id"> & { id?: string },
): EquipmentItem {
  return {
    id: partial.id ?? createId("shop"),
    name: partial.name,
    slot: partial.slot,
    description: partial.description,
    statBonuses: partial.statBonuses,
    rarity: partial.rarity,
    enhancementLevel: 0,
    buyPrice: partial.buyPrice,
    sellPrice: partial.sellPrice,
  };
}

const GENERIC_SHOP: EquipmentItem[] = [
  shopItem({
    name: "Traveler's Shortblade",
    slot: "weapon",
    statBonuses: { might: 1 },
    rarity: "common",
    buyPrice: 30,
  }),
  shopItem({
    name: "Reinforced Jerkin",
    slot: "armor",
    statBonuses: { grit: 1 },
    rarity: "common",
    buyPrice: 35,
  }),
  shopItem({
    name: "Trail Boots",
    slot: "boots",
    statBonuses: { agility: 1 },
    rarity: "common",
    buyPrice: 28,
  }),
  shopItem({
    name: "Wayfinder Pendant",
    slot: "accessory",
    statBonuses: { insight: 1 },
    rarity: "uncommon",
    buyPrice: 55,
  }),
  shopItem({
    name: "Signal Lantern",
    slot: "offhand",
    statBonuses: { spirit: 1 },
    rarity: "common",
    buyPrice: 22,
  }),
];

const SCENARIO_SHOP_OVERRIDES: Record<string, EquipmentItem[]> = {
  "Runeveil Archive": [
    shopItem({
      name: "Rune Etched Wand",
      slot: "weapon",
      statBonuses: { wits: 2 },
      rarity: "uncommon",
      buyPrice: 70,
      description: "Faint violet glyphs pulse when puzzles are near.",
    }),
    shopItem({
      name: "Archivist's Cloak",
      slot: "armor",
      statBonuses: { insight: 1, wits: 1 },
      rarity: "uncommon",
      buyPrice: 65,
    }),
  ],
  "Starlit Comet Harbor": [
    shopItem({
      name: "Comet Skiff Cutlass",
      slot: "weapon",
      statBonuses: { agility: 2 },
      rarity: "uncommon",
      buyPrice: 75,
    }),
    shopItem({
      name: "Voidwalk Boots",
      slot: "boots",
      statBonuses: { agility: 1, wits: 1 },
      rarity: "rare",
      buyPrice: 110,
    }),
  ],
  "Ashgate Zombie District": [
    shopItem({
      name: "Salvaged Rebar Club",
      slot: "weapon",
      statBonuses: { might: 2 },
      rarity: "common",
      buyPrice: 20,
    }),
    shopItem({
      name: "Scrap Plate Vest",
      slot: "armor",
      statBonuses: { grit: 2 },
      rarity: "common",
      buyPrice: 25,
    }),
  ],
};

export function getShopInventory(scenarioName?: string): EquipmentItem[] {
  const extras = scenarioName ? SCENARIO_SHOP_OVERRIDES[scenarioName] ?? [] : [];
  return [...GENERIC_SHOP, ...extras];
}

export function formatEncounterHint(encounter: RandomEncounter): string {
  switch (encounter.type) {
    case "combat":
      return `[Random encounter: ${encounter.enemyName} (${encounter.enemyThreat}) appears.]`;
    case "treasure":
      return `[Random encounter: ${encounter.title} — possible loot.]`;
    case "merchant":
      return "[Random encounter: a traveling merchant is nearby.]";
    case "blacksmith":
      return "[Random encounter: a traveling blacksmith can enhance gear.]";
    case "rest":
      return "[Random encounter: a brief safe rest spot.]";
  }
}
