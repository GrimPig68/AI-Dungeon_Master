import type { Character } from "@/lib/types";

/** Prefer an explicit selection; otherwise use the most recently updated hero. */
export function pickDefaultHeroId(
  heroes: Character[],
  preferredId?: string,
): string {
  if (heroes.length === 0) {
    return "";
  }

  if (preferredId && heroes.some((hero) => hero.id === preferredId)) {
    return preferredId;
  }

  const sorted = [...heroes].sort(
    (left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt),
  );
  return sorted[0]?.id ?? "";
}
