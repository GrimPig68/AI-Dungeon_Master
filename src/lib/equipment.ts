import { createId } from "./id";
import { STAT_MAX, STAT_MIN } from "./stats";
import type { Character, EquipmentItem, EquipmentSlot, StatBlock } from "./types";

export const EQUIPMENT_SLOTS: EquipmentSlot[] = [
  "weapon",
  "armor",
  "boots",
  "accessory",
  "offhand",
];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: "Weapon",
  armor: "Armor",
  boots: "Boots",
  accessory: "Accessory",
  offhand: "Off-hand",
};

export const MAX_ENHANCEMENT_LEVEL = 5;

const VALID_SLOTS = new Set<string>(EQUIPMENT_SLOTS);
const VALID_RARITIES = new Set(["common", "uncommon", "rare", "legendary"]);

function clampStat(value: number): number {
  return Math.max(STAT_MIN, Math.min(STAT_MAX, Math.floor(value)));
}

function normalizeStatBonuses(value: unknown): Partial<StatBlock> {
  if (!value || typeof value !== "object") {
    return {};
  }

  const record = value as Record<string, unknown>;
  const bonuses: Partial<StatBlock> = {};

  for (const key of Object.keys(record) as (keyof StatBlock)[]) {
    const raw = record[key];
    if (typeof raw === "number" && Number.isFinite(raw) && raw !== 0) {
      bonuses[key] = Math.floor(raw);
    }
  }

  return bonuses;
}

export function normalizeEquipmentItem(raw: unknown): EquipmentItem | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const slotRaw = typeof record.slot === "string" ? record.slot.trim() : "";

  if (!name || !VALID_SLOTS.has(slotRaw)) {
    return null;
  }

  const rarityRaw =
    typeof record.rarity === "string" ? record.rarity.trim() : "common";
  const rarity = VALID_RARITIES.has(rarityRaw)
    ? (rarityRaw as EquipmentItem["rarity"])
    : "common";

  const enhancementLevel =
    typeof record.enhancementLevel === "number" &&
    Number.isFinite(record.enhancementLevel)
      ? Math.max(0, Math.min(MAX_ENHANCEMENT_LEVEL, Math.floor(record.enhancementLevel)))
      : 0;

  return {
    id: typeof record.id === "string" ? record.id : createId("gear"),
    name,
    slot: slotRaw as EquipmentSlot,
    description:
      typeof record.description === "string"
        ? record.description.trim() || undefined
        : undefined,
    statBonuses: normalizeStatBonuses(record.statBonuses),
    rarity,
    enhancementLevel,
    buyPrice:
      typeof record.buyPrice === "number" && Number.isFinite(record.buyPrice)
        ? Math.max(0, Math.floor(record.buyPrice))
        : undefined,
    sellPrice:
      typeof record.sellPrice === "number" && Number.isFinite(record.sellPrice)
        ? Math.max(0, Math.floor(record.sellPrice))
        : undefined,
  };
}

export function normalizeEquipmentBag(value: unknown): EquipmentItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => normalizeEquipmentItem(entry))
    .filter((item): item is EquipmentItem => item !== null);
}

export function normalizeCharacterEquipment(
  value: unknown,
): Character["equipment"] {
  if (!value || typeof value !== "object") {
    return {};
  }

  const record = value as Record<string, unknown>;
  const equipment: Character["equipment"] = {};

  for (const slot of EQUIPMENT_SLOTS) {
    const item = normalizeEquipmentItem(record[slot]);
    if (item && item.slot === slot) {
      equipment[slot] = item;
    }
  }

  return equipment;
}

export function enhancementStatBonus(item: EquipmentItem): Partial<StatBlock> {
  const level = item.enhancementLevel ?? 0;
  if (level <= 0) {
    return {};
  }

  const bonus: Partial<StatBlock> = {};
  const entries = Object.entries(item.statBonuses) as [keyof StatBlock, number][];

  if (entries.length === 0) {
    bonus.might = level;
    return bonus;
  }

  const [primaryKey] = entries.sort((a, b) => b[1] - a[1])[0]!;
  bonus[primaryKey] = level;
  return bonus;
}

export function itemStatBonuses(item: EquipmentItem): Partial<StatBlock> {
  const combined: Partial<StatBlock> = { ...item.statBonuses };
  const enhancement = enhancementStatBonus(item);

  for (const [key, value] of Object.entries(enhancement) as [
    keyof StatBlock,
    number,
  ][]) {
    combined[key] = (combined[key] ?? 0) + value;
  }

  return combined;
}

export function sumEquipmentBonuses(
  equipment: Character["equipment"],
): Partial<StatBlock> {
  const total: Partial<StatBlock> = {};

  for (const item of Object.values(equipment)) {
    if (!item) {
      continue;
    }

    const bonuses = itemStatBonuses(item);
    for (const [key, value] of Object.entries(bonuses) as [
      keyof StatBlock,
      number,
    ][]) {
      total[key] = (total[key] ?? 0) + value;
    }
  }

  return total;
}

export function getEffectiveStats(character: Character): StatBlock {
  const bonuses = sumEquipmentBonuses(character.equipment);
  const stats = { ...character.stats };

  for (const key of Object.keys(stats) as (keyof StatBlock)[]) {
    stats[key] = clampStat(stats[key] + (bonuses[key] ?? 0));
  }

  return stats;
}

export function findEquipmentInBag(
  bag: EquipmentItem[],
  itemId: string,
): EquipmentItem | null {
  return bag.find((item) => item.id === itemId) ?? null;
}

export function equipItem(
  character: Character,
  itemId: string,
): { character: Character; error?: string } {
  const item = findEquipmentInBag(character.equipmentBag, itemId);
  if (!item) {
    return { character, error: "That gear is not in your bag." };
  }

  const bag = character.equipmentBag.filter((entry) => entry.id !== itemId);
  const equipment = { ...character.equipment };
  const displaced = equipment[item.slot];

  if (displaced) {
    bag.push(displaced);
  }

  equipment[item.slot] = item;

  return {
    character: {
      ...character,
      equipment,
      equipmentBag: bag,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function unequipItem(
  character: Character,
  slot: EquipmentSlot,
): { character: Character; error?: string } {
  const item = character.equipment[slot];
  if (!item) {
    return { character, error: "Nothing is equipped in that slot." };
  }

  const equipment = { ...character.equipment };
  delete equipment[slot];

  return {
    character: {
      ...character,
      equipment,
      equipmentBag: [...character.equipmentBag, item],
      updatedAt: new Date().toISOString(),
    },
  };
}

export function addEquipmentToBag(
  character: Character,
  items: EquipmentItem[],
): Character {
  if (items.length === 0) {
    return character;
  }

  return {
    ...character,
    equipmentBag: [...character.equipmentBag, ...items],
    updatedAt: new Date().toISOString(),
  };
}

export function removeEquipmentFromBag(
  character: Character,
  itemId: string,
): { character: Character; removed: EquipmentItem | null } {
  const removed = findEquipmentInBag(character.equipmentBag, itemId);
  if (!removed) {
    return { character, removed: null };
  }

  return {
    character: {
      ...character,
      equipmentBag: character.equipmentBag.filter((item) => item.id !== itemId),
      updatedAt: new Date().toISOString(),
    },
    removed,
  };
}

export function enhanceEquippedItem(
  character: Character,
  slot: EquipmentSlot,
): { character: Character; error?: string } {
  const item = character.equipment[slot];
  if (!item) {
    return { character, error: "Equip something in that slot first." };
  }

  const currentLevel = item.enhancementLevel ?? 0;
  if (currentLevel >= MAX_ENHANCEMENT_LEVEL) {
    return { character, error: "That item is already fully enhanced." };
  }

  const equipment = {
    ...character.equipment,
    [slot]: {
      ...item,
      enhancementLevel: currentLevel + 1,
    },
  };

  return {
    character: {
      ...character,
      equipment,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function equipmentItemFromGrant(
  grant: {
    name: string;
    slot?: EquipmentSlot;
    description?: string;
    statBonuses?: Partial<StatBlock>;
    rarity?: EquipmentItem["rarity"];
    buyPrice?: number;
    sellPrice?: number;
  },
): EquipmentItem {
  const slot = grant.slot ?? inferSlotFromName(grant.name);
  const rarity = grant.rarity ?? "common";

  return {
    id: createId("gear"),
    name: grant.name.trim(),
    slot,
    description: grant.description,
    statBonuses: grant.statBonuses ?? defaultBonusesForSlot(slot, rarity),
    rarity,
    enhancementLevel: 0,
    buyPrice: grant.buyPrice,
    sellPrice: grant.sellPrice ?? defaultSellPrice(rarity),
  };
}

function inferSlotFromName(name: string): EquipmentSlot {
  const lower = name.toLowerCase();

  if (/\b(sword|axe|bow|blade|staff|dagger|hammer|spear|mace|wand|rifle|pistol)\b/.test(lower)) {
    return "weapon";
  }

  if (/\b(shield|buckler|tome|lantern|torch)\b/.test(lower)) {
    return "offhand";
  }

  if (/\b(boots|shoes|greaves|sandals)\b/.test(lower)) {
    return "boots";
  }

  if (/\b(armor|mail|plate|vest|cloak|robe|helm|helmet|gauntlet)\b/.test(lower)) {
    return "armor";
  }

  return "accessory";
}

function defaultBonusesForSlot(
  slot: EquipmentSlot,
  rarity: EquipmentItem["rarity"],
): Partial<StatBlock> {
  const tier =
    rarity === "legendary" ? 2 : rarity === "rare" ? 2 : rarity === "uncommon" ? 1 : 1;

  switch (slot) {
    case "weapon":
      return { might: tier };
    case "armor":
      return { grit: tier };
    case "boots":
      return { agility: tier };
    case "offhand":
      return { wits: tier };
    case "accessory":
      return { insight: tier };
  }
}

function defaultSellPrice(rarity: EquipmentItem["rarity"]): number {
  switch (rarity) {
    case "legendary":
      return 120;
    case "rare":
      return 60;
    case "uncommon":
      return 25;
    default:
      return 10;
  }
}

export function formatEquipmentSummary(item: EquipmentItem): string {
  const bonuses = itemStatBonuses(item);
  const parts = Object.entries(bonuses)
    .filter(([, value]) => value !== 0)
    .map(([key, value]) => `${key} +${value}`);

  const enhance =
    (item.enhancementLevel ?? 0) > 0 ? ` +${item.enhancementLevel}` : "";

  return parts.length > 0
    ? `${item.name}${enhance} (${parts.join(", ")})`
    : `${item.name}${enhance}`;
}
