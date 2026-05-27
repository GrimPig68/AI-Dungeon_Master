import { describe, expect, it } from "vitest";
import {
  getShopInventory,
  isTravelOrExploreAction,
  rollRandomEncounter,
  rollTreasureDrop,
  shouldTriggerRandomEncounter,
} from "./loot";

describe("loot", () => {
  it("detects travel and explore actions", () => {
    expect(isTravelOrExploreAction("I explore the ruins")).toBe(true);
    expect(isTravelOrExploreAction("I attack the guard")).toBe(false);
  });

  it("rolls encounters with deterministic random source", () => {
    const encounter = rollRandomEncounter(2, () => 0.1);
    expect(["combat", "merchant", "treasure", "rest"]).toContain(encounter.type);
  });

  it("can force random encounters for travel actions", () => {
    expect(
      shouldTriggerRandomEncounter("I travel north", () => 0.01, 0.5),
    ).toBe(true);
    expect(
      shouldTriggerRandomEncounter("I greet the innkeeper", () => 0.01, 0.5),
    ).toBe(false);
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
