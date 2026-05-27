import { createId } from "./id";
import type { CampaignMonster, MonsterThreat } from "./types";

export const THREAT_MULTIPLIERS: Record<
  MonsterThreat,
  { dc: number; damage: number; xp: number }
> = {
  minion: { dc: -2, damage: -1, xp: 0.5 },
  standard: { dc: 0, damage: 0, xp: 1 },
  elite: { dc: 2, damage: 2, xp: 1.75 },
  boss: { dc: 4, damage: 4, xp: 3 },
};

const BASE_DC = 10;
const BASE_DAMAGE = 2;
const BASE_XP = 15;

export function scaledMonsterDc(partyLevel: number, threat: MonsterThreat = "standard"): number {
  const level = Math.max(1, Math.floor(partyLevel));
  const modifier = THREAT_MULTIPLIERS[threat].dc;

  return BASE_DC + level + modifier;
}

export function scaledMonsterDamage(
  partyLevel: number,
  threat: MonsterThreat = "standard",
): number {
  const level = Math.max(1, Math.floor(partyLevel));
  const modifier = THREAT_MULTIPLIERS[threat].damage;

  return Math.max(1, BASE_DAMAGE + Math.floor(level / 2) + modifier);
}

export function xpForMonsterDefeat(
  partyLevel: number,
  threat: MonsterThreat = "standard",
): number {
  const level = Math.max(1, Math.floor(partyLevel));
  const multiplier = THREAT_MULTIPLIERS[threat].xp;

  return Math.max(5, Math.floor((BASE_XP + level * 10) * multiplier));
}

export function averagePartyLevel(levels: number[]): number {
  if (levels.length === 0) {
    return 1;
  }

  const sum = levels.reduce((total, level) => total + Math.max(1, level), 0);
  return Math.max(1, Math.round(sum / levels.length));
}

export function createCampaignMonster(
  name: string,
  partyLevel: number,
  threat: MonsterThreat = "standard",
): CampaignMonster {
  return {
    id: createId("foe"),
    name: name.trim(),
    threat,
    level: Math.max(1, Math.floor(partyLevel)),
    defeated: false,
  };
}

export function inferThreatFromName(name: string): MonsterThreat {
  const lower = name.toLowerCase();

  if (/\b(boss|commander|captain|champion|overlord|guardian)\b/.test(lower)) {
    return "boss";
  }

  if (/\b(elite|veteran|champion|alpha|knight|captain)\b/.test(lower)) {
    return "elite";
  }

  if (/\b(minion|thrall|drone|swarm|rat|spider|shambler)\b/.test(lower)) {
    return "minion";
  }

  return "standard";
}

const DEFEAT_PATTERN =
  /\b(defeat(?:ed|s)?|vanquish(?:ed|es)?|destroy(?:ed|s)?|eliminate(?:d|s)?|fell(?:s)?|slay(?:s|ed)?|overpower(?:ed|s)?|cleared|downed|killed|subdued|felled)\b/i;

export function narrationSuggestsDefeat(text: string): boolean {
  return DEFEAT_PATTERN.test(text);
}

export function extractDefeatedEnemyNames(text: string): string[] {
  const names = new Set<string>();

  const quoted = text.matchAll(/["']([^"']{2,40})["']/g);
  for (const match of quoted) {
    if (DEFEAT_PATTERN.test(text.slice(Math.max(0, (match.index ?? 0) - 40), (match.index ?? 0) + 80))) {
      names.add(match[1]!.trim());
    }
  }

  const thePattern =
    /\b(?:the|a|an)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(?:is|are|was|were|lies|lay|falls|crumples|collapses|dissipates)/g;
  for (const match of text.matchAll(thePattern)) {
    names.add(match[1]!.trim());
  }

  return [...names];
}
