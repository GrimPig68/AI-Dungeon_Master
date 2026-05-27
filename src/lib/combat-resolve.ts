import { REST_HEAL_PATTERN } from "./adventure-healing";
import { rollDie, type RandomSource } from "./dice";
import { STAT_LABELS, type StatBlock } from "./types";

export type ActionRollResult = {
  d20: number;
  modifier: number;
  total: number;
  statLabel: string;
  summary: string;
  outcomeLabel: string;
  outcomeMeaning: string;
};

export type RollOutcomeBand = {
  label: string;
  range: string;
  meaning: string;
};

export type ActionRollPreview = {
  statKey: keyof StatBlock;
  statLabel: string;
  statScore: number;
  modifier: number;
  difficulty: number;
  bands: RollOutcomeBand[];
};

const DEFAULT_DIFFICULTY = 12;

export const COMBAT_PATTERN =
  /\b(attack|fight|strike|hit|slash|swing|shoot|fire|punch|kick|battle|enemy|enemies|foe|foes|guard|monster|zombie|skeleton|beast|defeat|vanquish|ambush|charge|dodge|block|parry|weapon|sword|bow|axe|spear|clear|confront|engage|combat|clash|duel|destroy|eliminate|subdue|overpower|takedown)\b/i;

const AGILITY_PATTERN =
  /\b(dodge|evade|sneak|stealth|hide|shoot|fire|bow|arrow|throw|escape|flee|run|climb|jump|acrobatic)\b/i;

const WITS_PATTERN =
  /\b(trick|outsmart|plan|tactic|trap|distract|solve|puzzle|decode|hack|lockpick|pick|disarm)\b/i;

const INSIGHT_PATTERN =
  /\b(notice|spot|search|investigate|listen|sense|detect|perceive|track|find|discover|examine|inspect)\b/i;

const SKILL_PATTERN = new RegExp(
  `${AGILITY_PATTERN.source}|${WITS_PATTERN.source}|${INSIGHT_PATTERN.source}`,
  "i",
);

export function needsActionRoll(action: string): boolean {
  return COMBAT_PATTERN.test(action) || SKILL_PATTERN.test(action);
}

export function statModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

function statLabelForKey(key: keyof StatBlock): string {
  return STAT_LABELS.find((stat) => stat.key === key)?.label ?? key;
}

function pickStat(
  action: string,
  stats?: StatBlock,
): { key: keyof StatBlock; label: string } {
  if (!stats) {
    return { key: "might", label: statLabelForKey("might") };
  }

  if (INSIGHT_PATTERN.test(action)) {
    return { key: "insight", label: statLabelForKey("insight") };
  }

  if (REST_HEAL_PATTERN.test(action)) {
    return { key: "spirit", label: statLabelForKey("spirit") };
  }

  if (WITS_PATTERN.test(action)) {
    return { key: "wits", label: statLabelForKey("wits") };
  }

  if (AGILITY_PATTERN.test(action)) {
    return { key: "agility", label: statLabelForKey("agility") };
  }

  return { key: "might", label: statLabelForKey("might") };
}

function formatModifier(modifier: number): string {
  return modifier >= 0 ? `+${modifier}` : `${modifier}`;
}

function outcomeForTotal(
  d20: number,
  total: number,
  difficulty: number,
): { label: string; meaning: string } {
  if (d20 === 1) {
    return {
      label: "Critical fail",
      meaning: "The attempt goes wrong in a noticeable way. Expect a setback.",
    };
  }

  if (d20 === 20) {
    return {
      label: "Critical success",
      meaning: "A standout moment. You pull off the action with extra flair or advantage.",
    };
  }

  if (total >= difficulty + 5) {
    return {
      label: "Strong success",
      meaning: "You succeed cleanly and may gain a small bonus detail or edge.",
    };
  }

  if (total >= difficulty) {
    return {
      label: "Success",
      meaning: "You do what you set out to do. The ref can narrate a solid win.",
    };
  }

  if (total >= difficulty - 3) {
    return {
      label: "Partial",
      meaning: "Mixed result. You make progress, but something complicates the scene.",
    };
  }

  return {
    label: "Fail",
    meaning: "The attempt does not work as planned. The scene may shift against you.",
  };
}

export function buildRollOutcomeBands(
  modifier: number,
  difficulty: number = DEFAULT_DIFFICULTY,
): RollOutcomeBand[] {
  const failMax = difficulty - 4;
  const partialMax = difficulty - 1;
  const successMax = difficulty + 4;

  return [
    {
      label: "Critical fail",
      range: "Natural 1",
      meaning: "Something goes wrong in a noticeable way.",
    },
    {
      label: "Fail",
      range: `Total ${failMax} or lower`,
      meaning: "The attempt does not succeed.",
    },
    {
      label: "Partial",
      range: `Total ${Math.max(1, failMax + 1)}–${partialMax}`,
      meaning: "Mixed result with a complication or trade-off.",
    },
    {
      label: "Success",
      range: `Total ${difficulty}–${successMax}`,
      meaning: "You succeed at what you tried to do.",
    },
    {
      label: "Strong / critical success",
      range: `Total ${successMax + 1}+ or natural 20`,
      meaning: "A standout win with extra benefit or style.",
    },
  ];
}

export function buildActionRollPreview(
  action: string,
  stats?: StatBlock,
  difficulty: number = DEFAULT_DIFFICULTY,
): ActionRollPreview {
  const { key, label } = pickStat(action, stats);
  const statScore = stats?.[key] ?? 10;
  const modifier = stats ? statModifier(statScore) : 0;

  return {
    statKey: key,
    statLabel: label,
    statScore,
    modifier,
    difficulty,
    bands: buildRollOutcomeBands(modifier, difficulty),
  };
}

export function buildActionRollResult(
  action: string,
  d20: number,
  stats?: StatBlock,
  difficulty: number = DEFAULT_DIFFICULTY,
): ActionRollResult {
  const safeD20 = Math.min(20, Math.max(1, Math.floor(d20)));
  const preview = buildActionRollPreview(action, stats, difficulty);
  const total = safeD20 + preview.modifier;
  const outcome = outcomeForTotal(safeD20, total, difficulty);
  const summary = `d20 (${safeD20}) ${formatModifier(preview.modifier)} ${preview.statLabel} = ${total} — ${outcome.label}`;

  return {
    d20: safeD20,
    modifier: preview.modifier,
    total,
    statLabel: preview.statLabel,
    summary,
    outcomeLabel: outcome.label,
    outcomeMeaning: outcome.meaning,
  };
}

export function resolveActionRoll(
  action: string,
  stats?: StatBlock,
  random: RandomSource = Math.random,
): ActionRollResult {
  const d20 = rollDie(20, random);
  return buildActionRollResult(action, d20, stats);
}
