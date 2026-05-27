import { describe, expect, it } from "vitest";
import { appendCheckpoint, createCheckpoint, latestCheckpoint } from "./checkpoints";
import type { Campaign, Character } from "./types";

const sampleCharacter: Character = {
  id: "hero_1",
  playerId: "player_1",
  playerName: "Alex",
  characterName: "Mira",
  characterClass: "warrior",
  level: 2,
  experience: 40,
  stats: {
    might: 14,
    agility: 12,
    grit: 12,
    wits: 10,
    insight: 10,
    spirit: 10,
  },
  currentHp: 10,
  maxHp: 16,
  inventory: [{ id: "item_1", name: "Lantern", quantity: 1 }],
  gold: 12,
  equipment: {},
  equipmentBag: [],
  isDead: false,
  campaignId: "camp_1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("checkpoints", () => {
  it("captures campaign and hero snapshots", () => {
    const campaign: Campaign = {
      id: "camp_1",
      playerId: "player_1",
      name: "Test",
      scenarioName: "Scenario",
      scenarioStarter: "Start",
      characterIds: ["hero_1"],
      messages: [{ speaker: "dm", text: "Hello" }],
      sceneSummary: "Porch",
      status: "active",
      checkpoints: [],
      activeMonsters: [],
      completionSummary: "",
      completedMilestones: [],
      turnCount: 0,
      objectiveProgress: 0,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const checkpoint = createCheckpoint(campaign, [sampleCharacter]);
    expect(checkpoint.messages).toHaveLength(1);
    expect(checkpoint.characterSnapshots.hero_1?.currentHp).toBe(10);
    expect(latestCheckpoint(appendCheckpoint([], checkpoint))?.id).toBe(
      checkpoint.id,
    );
  });
});
