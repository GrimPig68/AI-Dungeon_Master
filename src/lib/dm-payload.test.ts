import { describe, expect, it } from "vitest";
import { parseDmResponse } from "./dm-payload";

describe("parseDmResponse", () => {
  it("parses structured JSON game effects", () => {
    const parsed = parseDmResponse(
      JSON.stringify({
        narration: "The stalker falls.",
        damage: 2,
        defeatedEnemies: ["Ash Stalker"],
        itemsGranted: [{ name: "Signal Key", quantity: 1 }],
        campaignComplete: false,
      }),
    );

    expect(parsed.parseFailed).toBe(false);
    expect(parsed.narration).toBe("The stalker falls.");
    expect(parsed.payload.damage).toBe(2);
    expect(parsed.payload.defeatedEnemies).toEqual(["Ash Stalker"]);
    expect(parsed.payload.itemsGranted[0]?.name).toBe("Signal Key");
  });

  it("parses gold and equipment grants", () => {
    const parsed = parseDmResponse(
      JSON.stringify({
        narration: "Treasure!",
        goldGranted: 15,
        equipmentGranted: [{ name: "Trail Boots", slot: "boots", rarity: "common" }],
        merchantPresent: true,
        encounterType: "merchant",
      }),
    );

    expect(parsed.payload.goldGranted).toBe(15);
    expect(parsed.payload.equipmentGranted[0]?.name).toBe("Trail Boots");
    expect(parsed.payload.merchantPresent).toBe(true);
    expect(parsed.payload.encounterType).toBe("merchant");
  });

  it("parses milestone and objective progress fields", () => {
    const parsed = parseDmResponse(
      JSON.stringify({
        narration: "The vault opens.",
        milestoneReached: "reach-sealed-vault",
        milestonesReached: ["find-rune-clue"],
        objectiveProgress: 55,
      }),
    );

    expect(parsed.payload.milestoneReached).toBe("reach-sealed-vault");
    expect(parsed.payload.milestonesReached).toEqual(["find-rune-clue"]);
    expect(parsed.payload.objectiveProgress).toBe(55);
  });

  it("falls back to raw prose when JSON is missing", () => {
    const parsed = parseDmResponse("The wind howls through the ruins.");
    expect(parsed.parseFailed).toBe(true);
    expect(parsed.narration).toBe("The wind howls through the ruins.");
    expect(parsed.payload.damage).toBe(0);
  });
});
