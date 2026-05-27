import { describe, expect, it } from "vitest";
import { buildActionRollResult } from "./combat-resolve";
import { applyTurnEffects } from "./game-effects";
import type { Campaign, Character } from "./types";

const hero: Character = {
  id: "hero_1",
  playerId: "player_1",
  playerName: "Alex",
  characterName: "Mira",
  characterClass: "warrior",
  level: 2,
  experience: 0,
  stats: {
    might: 14,
    agility: 12,
    grit: 12,
    wits: 10,
    insight: 10,
    spirit: 10,
  },
  currentHp: 12,
  maxHp: 16,
  inventory: [],
  gold: 25,
  equipment: {},
  equipmentBag: [],
  isDead: false,
  campaignId: "camp_1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const campaign: Campaign = {
  id: "camp_1",
  playerId: "player_1",
  name: "Test",
  scenarioName: "Runeveil Archive",
  scenarioStarter: "Start",
  characterIds: ["hero_1"],
  messages: [],
  sceneSummary: "Fight",
  status: "active",
  checkpoints: [],
  activeMonsters: [
    {
      id: "foe_1",
      name: "Ash Stalker",
      threat: "standard",
      level: 2,
      defeated: false,
    },
  ],
  completionSummary: "",
  completedMilestones: [],
  turnCount: 19,
  objectiveProgress: 90,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("applyTurnEffects", () => {
  it("applies damage, defeats, loot, and completion flags", () => {
    const result = applyTurnEffects(hero, campaign, {
      narration: "Victory",
      damage: 3,
      healing: 0,
      defeatedEnemies: ["Ash Stalker"],
      itemsGranted: [{ name: "Signal Key", quantity: 1 }],
      itemsRemoved: [],
      newEnemies: [],
      goldGranted: 10,
      equipmentGranted: [{ name: "Signal Blade", slot: "weapon", rarity: "uncommon" }],
      encounterType: null,
      merchantPresent: false,
      blacksmithPresent: false,
      campaignComplete: true,
      completionReason: "The vault seal is broken.",
      milestoneReached: "seal-archive-gates",
      milestonesReached: [],
      objectiveProgress: 100,
    });

    expect(result.character.currentHp).toBe(9);
    expect(result.summary.defeatedMonsters).toEqual(["Ash Stalker"]);
    expect(result.summary.xpFromMonsters).toBeGreaterThan(0);
    expect(result.summary.goldEarned).toBeGreaterThan(10);
    expect(result.character.inventory[0]?.name).toBe("Signal Key");
    expect(result.character.equipmentBag[0]?.name).toBe("Signal Blade");
    expect(result.campaign.status).toBe("completed");
  });

  it("applies combat roll damage on failed attacks", () => {
    const roll = buildActionRollResult("I attack the guard", 3, hero.stats, 12);
    const result = applyTurnEffects(
      hero,
      campaign,
      {
        narration: "A rough exchange.",
        damage: 0,
        healing: 0,
        defeatedEnemies: [],
        itemsGranted: [],
        itemsRemoved: [],
        newEnemies: [],
        goldGranted: 0,
        equipmentGranted: [],
        encounterType: null,
        merchantPresent: false,
        blacksmithPresent: false,
        campaignComplete: false,
        completionReason: null,
        milestoneReached: null,
        milestonesReached: [],
        objectiveProgress: null,
      },
      { rollResult: roll, action: "I attack the guard" },
    );

    expect(result.summary.damageTaken).toBeGreaterThan(0);
  });

  it("applies rest healing and DM healing together", () => {
    const wounded = { ...hero, currentHp: 8 };
    const result = applyTurnEffects(
      wounded,
      campaign,
      {
        narration: "You bandage your wounds.",
        damage: 0,
        healing: 2,
        defeatedEnemies: [],
        itemsGranted: [],
        itemsRemoved: [],
        newEnemies: [],
        goldGranted: 0,
        equipmentGranted: [],
        encounterType: null,
        merchantPresent: false,
        blacksmithPresent: false,
        campaignComplete: false,
        completionReason: null,
        milestoneReached: null,
        milestonesReached: [],
        objectiveProgress: null,
      },
      { action: "I bandage my wounds", rollResult: null },
    );

    expect(result.summary.healingReceived).toBeGreaterThan(2);
    expect(result.character.currentHp).toBeGreaterThan(8);
  });
});
