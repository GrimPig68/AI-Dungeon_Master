import type { ActionRollResult } from "./combat-resolve";
import type { Character } from "./types";

export const REST_HEAL_PATTERN =
  /\b(rest|sleep|camp|heal|recover|bandage|bind wounds|tend wounds|first aid|meditate|catch breath|catch my breath|drink potion|use potion|herb|salve|medicine|patch up|mend|restore health|take a break|lie down|short rest|long rest|regain strength|catch your breath)\b/i;

export function isRestOrHealAction(action: string): boolean {
  return REST_HEAL_PATTERN.test(action);
}

export function needsRestHealRoll(
  action: string,
  currentHp: number,
  maxHp: number,
): boolean {
  return isRestOrHealAction(action) && currentHp < maxHp;
}

function spiritHealBonus(stats: Character["stats"]): number {
  return Math.max(0, Math.floor((stats.spirit - 10) / 2));
}

export function computeRestHealAmount(
  character: Character,
  action: string,
  options?: {
    activeThreatCount?: number;
    rollResult?: ActionRollResult | null;
  },
): number {
  if (!isRestOrHealAction(action)) {
    return 0;
  }

  const missing = character.maxHp - character.currentHp;
  if (missing <= 0 || character.isDead) {
    return 0;
  }

  const threats = options?.activeThreatCount ?? 0;
  const spiritBonus = spiritHealBonus(character.stats);
  const safeRest = threats === 0;
  const base = safeRest
    ? Math.max(1, Math.ceil(character.maxHp * 0.5) + spiritBonus)
    : Math.max(1, Math.ceil(character.maxHp * 0.25) + spiritBonus);

  const roll = options?.rollResult;
  if (!roll) {
    const withoutRoll = safeRest
      ? base
      : Math.max(1, Math.floor(base * 0.5));
    return Math.min(missing, withoutRoll);
  }

  switch (roll.outcomeLabel) {
    case "Critical fail":
      return 0;
    case "Fail":
      return Math.min(missing, Math.max(1, Math.floor(base * 0.25)));
    case "Partial":
      return Math.min(missing, Math.floor(base * 0.5));
    case "Success":
      return Math.min(missing, base);
    case "Strong success":
      return Math.min(missing, base + 2);
    case "Critical success":
      return missing;
    default:
      return Math.min(missing, base);
  }
}
