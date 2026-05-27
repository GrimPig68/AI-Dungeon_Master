import type { StatBlock } from "./types";

export const CHARACTER_CLASS_IDS = [
  "warrior",
  "mage",
  "rogue",
  "ranger",
  "healer",
] as const;

export type CharacterClassId = (typeof CHARACTER_CLASS_IDS)[number];

export type CharacterClass = {
  id: CharacterClassId;
  name: string;
  description: string;
  primaryStat: keyof StatBlock;
  secondaryStat: keyof StatBlock;
};

export const CHARACTER_CLASSES: Record<CharacterClassId, CharacterClass> = {
  warrior: {
    id: "warrior",
    name: "Warrior",
    description: "Frontline fighter with raw strength and staying power.",
    primaryStat: "might",
    secondaryStat: "grit",
  },
  mage: {
    id: "mage",
    name: "Mage",
    description: "Arcane spellcaster who reads patterns and bends energy.",
    primaryStat: "wits",
    secondaryStat: "insight",
  },
  rogue: {
    id: "rogue",
    name: "Rogue",
    description: "Quick, cunning adventurer who strikes from the shadows.",
    primaryStat: "agility",
    secondaryStat: "wits",
  },
  ranger: {
    id: "ranger",
    name: "Ranger",
    description: "Wilderness scout with sharp senses and steady aim.",
    primaryStat: "agility",
    secondaryStat: "insight",
  },
  healer: {
    id: "healer",
    name: "Healer",
    description: "Supportive mystic who mends allies and steadies the party.",
    primaryStat: "spirit",
    secondaryStat: "insight",
  },
};

export const CHARACTER_CLASS_LIST = CHARACTER_CLASS_IDS.map(
  (id) => CHARACTER_CLASSES[id],
);

const MAX_STAT = 18;

export function isCharacterClassId(value: string): value is CharacterClassId {
  return (CHARACTER_CLASS_IDS as readonly string[]).includes(value);
}

export function getCharacterClass(id: string): CharacterClass | undefined {
  return isCharacterClassId(id) ? CHARACTER_CLASSES[id] : undefined;
}

export function formatCharacterClass(value: string): string {
  return getCharacterClass(value)?.name ?? value;
}

export function resolveCharacterClass(value: string): CharacterClassId {
  if (isCharacterClassId(value)) {
    return value;
  }

  const lower = value.trim().toLowerCase();
  if (lower.includes("warrior") || lower === "adventurer" || lower.includes("fighter")) {
    return "warrior";
  }
  if (lower.includes("mage") || lower.includes("wizard") || lower.includes("scholar")) {
    return "mage";
  }
  if (lower.includes("rogue") || lower.includes("thief")) {
    return "rogue";
  }
  if (lower.includes("ranger") || lower.includes("scout")) {
    return "ranger";
  }
  if (lower.includes("healer") || lower.includes("cleric")) {
    return "healer";
  }

  return "warrior";
}

export function applyClassStatBonuses(
  stats: StatBlock,
  characterClass: CharacterClassId,
): StatBlock {
  const cls = CHARACTER_CLASSES[characterClass];

  return {
    ...stats,
    [cls.primaryStat]: Math.min(MAX_STAT, stats[cls.primaryStat] + 2),
    [cls.secondaryStat]: Math.min(MAX_STAT, stats[cls.secondaryStat] + 1),
  };
}
