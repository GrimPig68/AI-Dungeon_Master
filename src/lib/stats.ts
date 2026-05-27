import {
  applyClassStatBonuses,
  getCharacterClass,
  type CharacterClassId,
} from "./classes";
import { roll4d6DropLowest, type RandomSource } from "./dice";
import type { StatBlock } from "./types";

export const STAT_DESCRIPTIONS: Record<keyof StatBlock, string> = {
  might: "Melee strength, breaking things, and intimidating foes.",
  agility: "Dodging, sneaking, and ranged attacks.",
  grit: "Endurance, surviving hits, and pushing through pain.",
  wits: "Puzzles, arcane knowledge, and clever plans.",
  insight: "Noticing clues, reading people, and tracking.",
  spirit: "Healing, resisting fear, and mystical focus.",
};

export const STAT_MIN = 3;
export const STAT_MAX = 18;
export const STARTING_LEVEL = 1;

function rollBaseStatBlock(random?: RandomSource): StatBlock {
  return {
    might: roll4d6DropLowest(random),
    agility: roll4d6DropLowest(random),
    grit: roll4d6DropLowest(random),
    wits: roll4d6DropLowest(random),
    insight: roll4d6DropLowest(random),
    spirit: roll4d6DropLowest(random),
  };
}

export function rollStatBlock(
  characterClass?: CharacterClassId,
  random?: RandomSource,
): StatBlock {
  const stats = rollBaseStatBlock(random);

  if (!characterClass) {
    return stats;
  }

  return applyClassStatBonuses(stats, characterClass);
}

export function sumStats(stats: StatBlock): number {
  return Object.values(stats).reduce((sum, value) => sum + value, 0);
}

export function levelUpStatGain(
  statKey: keyof StatBlock,
  characterClass: string,
): number {
  const cls = getCharacterClass(characterClass);
  if (cls?.primaryStat === statKey) {
    return 2;
  }

  return 1;
}

export function canApplyLevelUpStat(
  stats: StatBlock,
  statKey: keyof StatBlock,
  gain: number,
): boolean {
  return stats[statKey] + gain <= STAT_MAX;
}

export function applyLevelUpStat(
  stats: StatBlock,
  statKey: keyof StatBlock,
  gain: number,
): StatBlock {
  return {
    ...stats,
    [statKey]: Math.min(STAT_MAX, stats[statKey] + gain),
  };
}
