export type DieSides = 4 | 6 | 8 | 10 | 12 | 20;

export type RollResult = {
  sides: DieSides;
  count: number;
  rolls: number[];
  total: number;
  dropped?: number[];
};

export type RandomSource = () => number;

const defaultRandom: RandomSource = () => Math.random();

export function rollDie(
  sides: DieSides,
  random: RandomSource = defaultRandom,
): number {
  return Math.floor(random() * sides) + 1;
}

export function rollDice(
  count: number,
  sides: DieSides,
  random: RandomSource = defaultRandom,
): RollResult {
  const safeCount = Math.max(1, Math.floor(count));
  const rolls = Array.from({ length: safeCount }, () => rollDie(sides, random));
  return {
    sides,
    count: safeCount,
    rolls,
    total: rolls.reduce((sum, value) => sum + value, 0),
  };
}

export function roll4d6DropLowest(random: RandomSource = defaultRandom): number {
  const rolls = Array.from({ length: 4 }, () => rollDie(6, random));
  const sorted = [...rolls].sort((a, b) => a - b);
  return sorted.slice(1).reduce((sum, value) => sum + value, 0);
}

export function formatRollResult(result: RollResult): string {
  const rollsText = result.rolls.join(", ");
  if (result.dropped && result.dropped.length > 0) {
    const droppedText = result.dropped.join(", ");
    return `${rollsText} (dropped ${droppedText}) = ${result.total}`;
  }
  return `${rollsText} = ${result.total}`;
}
