import type { CharacterClassId } from "./classes";
import { resolveCharacterClass } from "./classes";
import type { Character, StatBlock } from "./types";

/** Base hit points at level 1, before Grit bonus. */
export const CLASS_BASE_HP: Record<CharacterClassId, number> = {
  warrior: 12,
  mage: 6,
  rogue: 8,
  ranger: 10,
  healer: 8,
};

/** Hit points gained on each level after the first. */
export const CLASS_HP_PER_LEVEL: Record<CharacterClassId, number> = {
  warrior: 4,
  mage: 2,
  rogue: 3,
  ranger: 3,
  healer: 3,
};

export function gritHpBonus(stats: StatBlock): number {
  return Math.max(0, Math.floor((stats.grit - 10) / 2));
}

export function maxHpForCharacter(
  characterClass: string,
  level: number,
  stats: StatBlock,
): number {
  const classId = resolveCharacterClass(characterClass);
  const safeLevel = Math.max(1, Math.floor(level));
  const base = CLASS_BASE_HP[classId];
  const perLevel = CLASS_HP_PER_LEVEL[classId];
  const fromLevels = base + (safeLevel - 1) * perLevel;

  return Math.max(1, fromLevels + gritHpBonus(stats));
}

export function hpPerLevelGain(characterClass: string): number {
  return CLASS_HP_PER_LEVEL[resolveCharacterClass(characterClass)];
}

export function hpProgress(
  currentHp: number,
  maxHp: number,
): { current: number; max: number; percent: number } {
  const max = Math.max(1, maxHp);
  const current = Math.max(0, Math.min(currentHp, max));
  const percent = Math.min(100, Math.round((current / max) * 100));

  return { current, max, percent };
}

export function isCharacterDead(
  character: Pick<Character, "currentHp" | "isDead">,
): boolean {
  return character.isDead || character.currentHp <= 0;
}

export function applyDamage(
  currentHp: number,
  damage: number,
): { currentHp: number; isDead: boolean } {
  const nextHp = Math.max(0, currentHp - Math.max(0, Math.floor(damage)));
  return { currentHp: nextHp, isDead: nextHp <= 0 };
}

export function applyHealing(
  currentHp: number,
  maxHp: number,
  healing: number,
): number {
  return Math.min(maxHp, currentHp + Math.max(0, Math.floor(healing)));
}

export function applyLevelUpHp(
  currentHp: number,
  maxHp: number,
  characterClass: string,
): { currentHp: number; maxHp: number } {
  const gain = hpPerLevelGain(characterClass);
  const nextMax = maxHp + gain;

  return {
    maxHp: nextMax,
    currentHp: nextMax,
  };
}
