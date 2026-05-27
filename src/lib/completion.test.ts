import { describe, expect, it } from "vitest";
import { applyTurnEffects } from "./game-effects";
import { evaluateCompletion, applyProgressUpdates, mergeMilestones } from "./completion";
import { storyContextFromScenario } from "./campaign-story";
import { findScenarioByName } from "./scenarios";
import type { Campaign, Character } from "./types";
import type { DmGamePayload } from "./dm-payload";

const scenario = findScenarioByName("Runeveil Archive")!;
const story = storyContextFromScenario(scenario);

function baseCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    id: "camp_1",
    playerId: "player_1",
    name: "Archive Run",
    scenarioName: scenario.name,
    scenarioStarter: scenario.starter,
    characterIds: ["hero_1"],
    messages: [],
    sceneSummary: "In the stacks",
    status: "active",
    checkpoints: [],
    activeMonsters: [],
    completionSummary: "",
    completedMilestones: [],
    turnCount: 0,
    objectiveProgress: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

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

function victoryPayload(overrides: Partial<DmGamePayload> = {}): DmGamePayload {
  return {
    narration: "Victory",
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
    campaignComplete: true,
    completionReason: "The archive mystery is solved.",
    milestoneReached: "seal-archive-gates",
    milestonesReached: [],
    objectiveProgress: 100,
    ...overrides,
  };
}

describe("completion guardrails", () => {
  it("blocks completion when turn count is below the scenario minimum", () => {
    const campaign = baseCampaign({
      turnCount: 2,
      completedMilestones: scenario.milestones.map((milestone) => milestone.id),
      objectiveProgress: 100,
    });

    const result = evaluateCompletion(
      campaign,
      victoryPayload(),
      story,
      applyProgressUpdates(campaign, victoryPayload(), story),
    );

    expect(result.allowed).toBe(false);
    expect(result.blockedReason).toBe("The story isn't ready to conclude yet");
  });

  it("blocks completion when milestones and objective progress are insufficient", () => {
    const campaign = baseCampaign({ turnCount: 20 });

    const result = evaluateCompletion(
      campaign,
      victoryPayload({ objectiveProgress: 40, milestoneReached: null }),
      story,
      applyProgressUpdates(
        campaign,
        victoryPayload({ objectiveProgress: 40, milestoneReached: null }),
        story,
      ),
    );

    expect(result.allowed).toBe(false);
    expect(result.blockedReason).toBe("Major story beats remain unfinished");
  });

  it("blocks completion when the final milestone is missing and progress is low", () => {
    const mediumScenario = findScenarioByName("Starlit Comet Harbor")!;
    const mediumStory = storyContextFromScenario(mediumScenario);
    const campaign = baseCampaign({
      scenarioName: mediumScenario.name,
      scenarioStarter: mediumScenario.starter,
      turnCount: 12,
      completedMilestones: [
        "decode-distress-pulse",
        "unlock-sealed-bay",
        "reach-signal-origin",
      ],
      objectiveProgress: 70,
    });

    const payload = victoryPayload({
      milestoneReached: null,
      objectiveProgress: 70,
    });

    const result = evaluateCompletion(
      campaign,
      payload,
      mediumStory,
      applyProgressUpdates(campaign, payload, mediumStory),
    );

    expect(result.allowed).toBe(false);
    expect(result.blockedReason).toBe("The final challenge hasn't been resolved yet");
  });

  it("allows completion when guardrails are satisfied", () => {
    const campaign = baseCampaign({
      turnCount: 20,
      completedMilestones: ["find-rune-clue", "reach-sealed-vault", "confront-rune-warden"],
      objectiveProgress: 85,
    });

    const result = evaluateCompletion(
      campaign,
      victoryPayload({ milestoneReached: null, objectiveProgress: 85 }),
      story,
      applyProgressUpdates(
        campaign,
        victoryPayload({ milestoneReached: null, objectiveProgress: 85 }),
        story,
      ),
    );

    expect(result.allowed).toBe(true);
  });

  it("allows parent override regardless of progress", () => {
    const campaign = baseCampaign({ turnCount: 1 });

    const result = evaluateCompletion(
      campaign,
      victoryPayload(),
      story,
      applyProgressUpdates(campaign, victoryPayload(), story),
      { parentOverride: true },
    );

    expect(result.allowed).toBe(true);
  });

  it("applyTurnEffects keeps narration progress but blocks early completion", () => {
    const campaign = baseCampaign({ turnCount: 1 });
    const payload = victoryPayload({
      milestoneReached: "find-rune-clue",
      objectiveProgress: 25,
    });

    const result = applyTurnEffects(hero, campaign, payload);

    expect(result.campaign.status).toBe("active");
    expect(result.summary.completionBlocked).toBe(true);
    expect(result.summary.completionBlockedReason).toBe(
      "The story isn't ready to conclude yet",
    );
    expect(result.campaign.completedMilestones).toContain("find-rune-clue");
    expect(result.campaign.turnCount).toBe(2);
    expect(result.campaign.objectiveProgress).toBe(25);
  });

  it("applyTurnEffects completes when guardrails pass", () => {
    const campaign = baseCampaign({
      turnCount: 19,
      completedMilestones: ["find-rune-clue", "reach-sealed-vault", "confront-rune-warden"],
      objectiveProgress: 90,
    });

    const result = applyTurnEffects(
      hero,
      campaign,
      victoryPayload({ milestoneReached: "seal-archive-gates" }),
    );

    expect(result.campaign.status).toBe("completed");
    expect(result.summary.campaignCompleted).toBe(true);
    expect(result.summary.completionBlocked).toBe(false);
  });
});

describe("milestone merging", () => {
  it("merges valid milestone ids and ignores unknown ids", () => {
    const merged = mergeMilestones(
      ["find-rune-clue"],
      {
        milestoneReached: "reach-sealed-vault",
        milestonesReached: ["unknown-id", "confront-rune-warden"],
      } as DmGamePayload,
      scenario.milestones.map((milestone) => milestone.id),
    );

    expect(merged).toEqual([
      "find-rune-clue",
      "reach-sealed-vault",
      "confront-rune-warden",
    ]);
  });
});

describe("short scenario balance", () => {
  it("requires only two milestones for Ashgate Zombie District", () => {
    const shortScenario = findScenarioByName("Ashgate Zombie District")!;
    const shortStory = storyContextFromScenario(shortScenario);
    const campaign = baseCampaign({
      scenarioName: shortScenario.name,
      scenarioStarter: shortScenario.starter,
      turnCount: 6,
      completedMilestones: ["decode-warning-lights", "cross-district-safely"],
      objectiveProgress: 50,
    });

    const payload = victoryPayload({
      milestoneReached: "reach-greenhouse-sanctuary",
      objectiveProgress: 60,
    });

    const progress = applyProgressUpdates(campaign, payload, shortStory);
    const result = evaluateCompletion(campaign, payload, shortStory, progress);

    expect(result.allowed).toBe(true);
  });
});
