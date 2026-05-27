import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as dmPost } from "@/app/api/dm/route";
import { createCampaign, getCampaign, updateCampaign } from "./campaigns-store";
import { saveCharacter } from "./characters-store";
import type { DmGamePayload } from "./dm-payload";
import { parseDmResponse } from "./dm-payload";
import { applyTurnEffects } from "./game-effects";
import { createPlayer } from "./players-store";
import { scenarioCards } from "./scenarios";
import { rollStatBlock } from "./stats";

describe("game completion dry run", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("completes a campaign end-to-end when the DM sets campaignComplete", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-complete-"));
    const scenario = scenarioCards[0]!;

    const player = await createPlayer("Dry Run Player", dataDir);
    const campaign = await createCampaign(
      {
        playerId: player.id,
        name: `${scenario.name} campaign`,
        scenarioName: scenario.name,
        scenarioStarter: scenario.starter,
        messages: [{ speaker: "dm", text: scenario.intro }],
      },
      dataDir,
    );

    const hero = await saveCharacter(
      {
        playerId: player.id,
        playerName: player.name,
        characterName: "Mira",
        characterClass: "warrior",
        stats: rollStatBlock("warrior", () => 0.5),
        campaignId: campaign.id,
      },
      dataDir,
    );

    await updateCampaign(
      campaign.id,
      { characterIds: [hero.id] },
      player.id,
      dataDir,
    );

    const exploreResponse = parseDmResponse(
      JSON.stringify({
        narration: "The rune sequence shifts and reveals a hidden stair.",
        damage: 0,
        healing: 0,
        defeatedEnemies: [],
        itemsGranted: [{ name: "Rune Shard", quantity: 1 }],
        itemsRemoved: [],
        newEnemies: [],
        goldGranted: 5,
        equipmentGranted: [],
        encounterType: null,
        merchantPresent: false,
        blacksmithPresent: false,
        campaignComplete: false,
        completionReason: null,
        milestoneReached: null,
        milestonesReached: [],
        objectiveProgress: null,
      }),
    );

    expect(exploreResponse.parseFailed).toBe(false);

    const midTurn = applyTurnEffects(hero, campaign, exploreResponse.payload, {
      action: "I compare the rune sequence on the ledger.",
    });

    expect(midTurn.campaign.status).toBe("active");
    expect(midTurn.character.inventory.some((item) => item.name === "Rune Shard")).toBe(
      true,
    );

    const progressedCampaign = {
      ...midTurn.campaign,
      turnCount: 19,
      completedMilestones: [
        "find-rune-clue",
        "reach-sealed-vault",
        "confront-rune-warden",
      ],
      objectiveProgress: 90,
    };

    await updateCampaign(
      campaign.id,
      {
        messages: [
          { speaker: "dm", text: scenario.intro },
          { speaker: "player", text: "I compare the rune sequence on the ledger." },
          { speaker: "dm", text: exploreResponse.narration },
        ],
        sceneSummary: "I compare the rune sequence on the ledger.",
        activeMonsters: progressedCampaign.activeMonsters,
        turnCount: progressedCampaign.turnCount,
        completedMilestones: progressedCampaign.completedMilestones,
        objectiveProgress: progressedCampaign.objectiveProgress,
      },
      player.id,
      dataDir,
    );

    const victoryJson = JSON.stringify({
      narration:
        "The final seal breaks. The archive's lost apprentices are named, and the rune gates close in peace.",
      damage: 0,
      healing: 2,
      defeatedEnemies: ["Rune Warden"],
      itemsGranted: [],
      itemsRemoved: [],
      newEnemies: [],
      goldGranted: 20,
      equipmentGranted: [],
      encounterType: null,
      merchantPresent: false,
      blacksmithPresent: false,
      campaignComplete: true,
      completionReason: "The archive mystery is solved and the rune gates are sealed.",
      milestoneReached: "seal-archive-gates",
      milestonesReached: [],
      objectiveProgress: 100,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ response: victoryJson })),
    );

    const dmResponse = await dmPost(
      new Request("http://localhost/api/dm", {
        method: "POST",
        body: JSON.stringify({
          action: "I place the final rune shard and seal the archive gates.",
          context: {
            heroName: midTurn.character.characterName,
            heroClass: "Warrior",
            level: midTurn.character.level,
            currentHp: midTurn.character.currentHp,
            maxHp: midTurn.character.maxHp,
            gold: midTurn.character.gold,
            inventory: midTurn.character.inventory.map((item) => item.name),
            sceneSummary: "I compare the rune sequence on the ledger.",
          },
        }),
      }),
    );

    const dmData = (await dmResponse.json()) as {
      response?: string;
      gameEffects?: ReturnType<typeof parseDmResponse>["payload"];
      parseFailed?: boolean;
    };

    expect(dmData.parseFailed).toBe(false);
    expect(dmData.gameEffects?.campaignComplete).toBe(true);
    expect(dmData.gameEffects?.completionReason).toBe(
      "The archive mystery is solved and the rune gates are sealed.",
    );

    const victoryEffects = parseDmResponse(victoryJson).payload;

    const finalTurn = applyTurnEffects(
      midTurn.character,
      progressedCampaign,
      victoryEffects,
      {
        action: "I place the final rune shard and seal the archive gates.",
        narrationFallback: dmData.response,
      },
    );

    expect(finalTurn.campaign.status).toBe("completed");
    expect(finalTurn.campaign.completionSummary).toBe(
      "The archive mystery is solved and the rune gates are sealed.",
    );
    expect(finalTurn.summary.campaignCompleted).toBe(true);

    const saved = await updateCampaign(
      campaign.id,
      {
        status: finalTurn.campaign.status,
        completionSummary: finalTurn.campaign.completionSummary,
        messages: [
          { speaker: "dm", text: scenario.intro },
          { speaker: "player", text: "I compare the rune sequence on the ledger." },
          { speaker: "dm", text: exploreResponse.narration },
          {
            speaker: "player",
            text: "I place the final rune shard and seal the archive gates.",
          },
          { speaker: "dm", text: dmData.response! },
        ],
        activeMonsters: finalTurn.campaign.activeMonsters,
      },
      player.id,
      dataDir,
    );

    expect(saved?.status).toBe("completed");
    expect(saved?.completionSummary).toContain("archive mystery");

    const reloaded = await getCampaign(campaign.id, player.id, dataDir);
    expect(reloaded?.status).toBe("completed");
    expect(reloaded?.messages.at(-1)?.text).toContain("final seal breaks");
  });

  it("accepts gameComplete as an alias for campaignComplete", () => {
    const parsed = parseDmResponse(
      JSON.stringify({
        narration: "Victory!",
        gameComplete: true,
        victoryReason: "The comet signal is restored.",
      }),
    );

    expect(parsed.payload.campaignComplete).toBe(true);
    expect(parsed.payload.completionReason).toBe("The comet signal is restored.");
  });
});
