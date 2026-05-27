import type { ActionRollResult } from "./combat-resolve";
import type { Character } from "./types";

/** Base XP for any completed adventure action (after the DM responds). */
export const BASE_ACTION_XP = 20;

/**
 * XP needed to advance from the current level to the next.
 * Level 1 → 2 at 100 XP, then 200, 300, … (100 × current level).
 * Monster defeat XP (see monsters.ts) supplements the ~20–40 action XP per turn.
 */
export function xpToNextLevel(level: number): number {
  return 100 * Math.max(1, Math.floor(level));
}

export function normalizeExperience(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
}

export function isReadyToLevelUp(
  character: Pick<Character, "level" | "experience">,
): boolean {
  return character.experience >= xpToNextLevel(character.level);
}

const ROLL_XP_BONUS: Record<string, number> = {
  "Critical fail": 0,
  Fail: 0,
  Partial: 5,
  Success: 10,
  "Strong success": 15,
  "Critical success": 20,
};

/**
 * Award XP after a completed action. Every successful turn earns base XP;
 * actions that required a d20 roll add a small bonus from the outcome band.
 */
export function xpAwardForAction(
  rollResult: ActionRollResult | null | undefined,
): number {
  if (!rollResult) {
    return BASE_ACTION_XP;
  }

  const bonus = ROLL_XP_BONUS[rollResult.outcomeLabel] ?? 0;
  return BASE_ACTION_XP + bonus;
}

export function experienceProgress(
  level: number,
  experience: number,
): { current: number; needed: number; percent: number } {
  const needed = xpToNextLevel(level);
  const current = Math.min(experience, needed);
  const percent = needed > 0 ? Math.min(100, Math.round((current / needed) * 100)) : 0;

  return { current, needed, percent };
}

export function applyExperienceGain(
  level: number,
  experience: number,
  amount: number,
): { level: number; experience: number; readyToLevelUp: boolean } {
  const nextExperience = experience + Math.max(0, Math.floor(amount));

  return {
    level,
    experience: nextExperience,
    readyToLevelUp: nextExperience >= xpToNextLevel(level),
  };
}
