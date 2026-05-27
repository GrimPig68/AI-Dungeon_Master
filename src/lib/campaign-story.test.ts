import { describe, expect, it } from "vitest";
import { resolveCampaignStory, resolveStoryFromRequestContext } from "./campaign-story";
import type { Campaign } from "./types";

describe("campaign-story", () => {
  it("prefers generated campaign story fields when present", () => {
    const campaign: Campaign = {
      id: "camp_1",
      playerId: "player_1",
      name: "Test",
      scenarioName: "Legacy Name",
      scenarioStarter: "Start.",
      characterIds: [],
      messages: [{ speaker: "dm", text: "Opening scene." }],
      sceneSummary: "",
      status: "active",
      checkpoints: [],
      activeMonsters: [],
      completionSummary: "",
      completedMilestones: [],
      turnCount: 0,
      objectiveProgress: 0,
      generatedAt: "2026-01-01T00:00:00.000Z",
      storyTitle: "Lantern Signal Case",
      storyHook: "A missing keeper",
      setting: "Storm coast",
      objective: "Find the keeper",
      milestones: [{ id: "read-signal-log", label: "Read the signal log" }],
      minTurnsBeforeCompletion: 8,
      suggestedLength: "short",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const story = resolveCampaignStory(campaign);

    expect(story?.title).toBe("Lantern Signal Case");
    expect(story?.isGenerated).toBe(true);
    expect(story?.milestones).toHaveLength(1);
  });

  it("falls back to static scenario data for legacy saves", () => {
    const story = resolveStoryFromRequestContext({
      scenarioName: "Moonshiver Manor",
    });

    expect(story?.title).toBe("Moonshiver Manor");
    expect(story?.isGenerated).toBe(false);
    expect(story?.milestones.length).toBeGreaterThan(0);
  });
});
