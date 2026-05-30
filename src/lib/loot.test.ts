import { describe, expect, it } from "vitest";
import {
  ENCOUNTER_ROLL,
  RANDOM_ENCOUNTER_CHANCE,
  getShopInventory,
  isTravelOrExploreAction,
  rollRandomEncounter,
  rollTreasureDrop,
  shouldTriggerRandomEncounter,
} from "./loot";

function d20Roll(value: number): () => number {
  return () => (value - 1) / 20;
}

describe("loot", () => {
  it("detects travel and explore actions", () => {
    expect(isTravelOrExploreAction("I explore the ruins")).toBe(true);
    expect(isTravelOrExploreAction("I go north")).toBe(true);
    expect(isTravelOrExploreAction("I walk down the path")).toBe(true);
    expect(isTravelOrExploreAction("I attack the guard")).toBe(false);
  });

  it("rolls encounters with deterministic random source", () => {
    const encounter = rollRandomEncounter(2, () => 0.1);
    expect(["combat", "merchant", "blacksmith", "treasure", "rest"]).toContain(
      encounter.type,
    );
  });

  it("rolls random encounters for any action, not only travel", () => {
    expect(
      shouldTriggerRandomEncounter("I travel north", () => 0.01, 0.5),
    ).toBe(true);
    expect(
      shouldTriggerRandomEncounter("I greet the innkeeper", () => 0.01, 0.5),
    ).toBe(true);
    expect(
      shouldTriggerRandomEncounter("I attack the guard", () => 0.6, 0.5),
    ).toBe(false);
  });

  it("uses the raised default encounter chance on every turn", () => {
    expect(RANDOM_ENCOUNTER_CHANCE).toBe(0.65);
    expect(shouldTriggerRandomEncounter("I talk to the guard", () => 0.64)).toBe(true);
    expect(shouldTriggerRandomEncounter("I talk to the guard", () => 0.66)).toBe(false);
  });

  it("weights combat above shop and blacksmith on the encounter table", () => {
    const combatShare =
      ENCOUNTER_ROLL.combatMax / 20;
    const merchantShare =
      (ENCOUNTER_ROLL.merchantMax - ENCOUNTER_ROLL.combatMax) / 20;
    const blacksmithShare =
      (ENCOUNTER_ROLL.blacksmithMax - ENCOUNTER_ROLL.merchantMax) / 20;

    expect(combatShare).toBeGreaterThan(merchantShare);
    expect(combatShare).toBeGreaterThan(blacksmithShare);
    expect(combatShare).toBeGreaterThan(merchantShare + blacksmithShare);
  });

  it("keeps effective monster rate above shop and blacksmith on any action", () => {
    const combatRate = RANDOM_ENCOUNTER_CHANCE * (ENCOUNTER_ROLL.combatMax / 20);
    const merchantRate =
      RANDOM_ENCOUNTER_CHANCE *
      ((ENCOUNTER_ROLL.merchantMax - ENCOUNTER_ROLL.combatMax) / 20);
    const blacksmithRate =
      RANDOM_ENCOUNTER_CHANCE *
      ((ENCOUNTER_ROLL.blacksmithMax - ENCOUNTER_ROLL.merchantMax) / 20);

    expect(combatRate).toBeGreaterThan(merchantRate);
    expect(combatRate).toBeGreaterThan(blacksmithRate);
    expect(combatRate).toBeGreaterThan(merchantRate + blacksmithRate);
  });

  it("rolls each encounter type at its d20 threshold", () => {
    expect(rollRandomEncounter(2, d20Roll(ENCOUNTER_ROLL.combatMax)).type).toBe(
      "combat",
    );
    expect(rollRandomEncounter(2, d20Roll(ENCOUNTER_ROLL.merchantMax)).type).toBe(
      "merchant",
    );
    expect(
      rollRandomEncounter(2, d20Roll(ENCOUNTER_ROLL.blacksmithMax)).type,
    ).toBe("blacksmith");
    expect(rollRandomEncounter(2, d20Roll(ENCOUNTER_ROLL.treasureMax)).type).toBe(
      "treasure",
    );
    expect(rollRandomEncounter(2, d20Roll(20)).type).toBe("rest");
  });

  it("rolls treasure with gold and occasional gear", () => {
    const drop = rollTreasureDrop(3, () => 0.99);
    expect(drop.gold).toBeGreaterThan(0);
  });

  it("includes scenario-specific shop stock", () => {
    const generic = getShopInventory();
    const harbor = getShopInventory("Starlit Comet Harbor");
    expect(generic.length).toBeGreaterThan(0);
    expect(harbor.length).toBeGreaterThan(generic.length);
  });
});
