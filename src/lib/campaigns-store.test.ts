import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createCampaign, linkCharacterToCampaign, listCampaigns, saveCampaignCheckpoint, updateCampaign } from "./campaigns-store";
import { saveCharacter } from "./characters-store";
import { createPlayer } from "./players-store";
import { rollStatBlock } from "./stats";

describe("campaigns-store", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
  });

  it("creates and updates campaigns", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Test Player", dataDir);
    const campaign = await createCampaign(
      {
        playerId: player.id,
        name: "Lantern Run",
        scenarioName: "Moonshiver Manor",
        scenarioStarter: "Start Moonshiver Manor.",
        messages: [{ speaker: "dm", text: "Rain taps the porch." }],
      },
      dataDir,
    );

    const updated = await updateCampaign(
      campaign.id,
      {
        messages: [
          { speaker: "dm", text: "Rain taps the porch." },
          { speaker: "player", text: "I knock twice." },
        ],
        sceneSummary: "Hero at the porch",
      },
      player.id,
      dataDir,
    );

    expect(updated?.sceneSummary).toBe("Hero at the porch");
    expect(updated?.status).toBe("active");
    const campaigns = await listCampaigns(player.id, dataDir);
    expect(campaigns[0]?.id).toBe(campaign.id);
  });

  it("saves checkpoints with hero snapshots", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Test Player", dataDir);
    const campaign = await createCampaign(
      {
        playerId: player.id,
        name: "Checkpoint Run",
        scenarioName: "Moonshiver Manor",
        scenarioStarter: "Start.",
        messages: [{ speaker: "dm", text: "Rain taps the porch." }],
      },
      dataDir,
    );
    const hero = await saveCharacter(
      {
        playerId: player.id,
        playerName: "Alex",
        characterName: "Mira",
        characterClass: "warrior",
        stats: rollStatBlock("warrior", () => 0.99),
        campaignId: campaign.id,
      },
      dataDir,
    );

    const saved = await saveCampaignCheckpoint(campaign.id, [hero], player.id, dataDir);
    expect(saved?.checkpoints).toHaveLength(1);
    expect(saved?.checkpoints[0]?.characterSnapshots[hero.id]?.maxHp).toBe(hero.maxHp);
  });

  it("links characters to campaigns", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Test Player", dataDir);
    const campaign = await createCampaign(
      {
        playerId: player.id,
        name: "Harbor Run",
        scenarioName: "Starlit Comet Harbor",
        scenarioStarter: "Start Starlit Comet Harbor.",
        messages: [{ speaker: "dm", text: "The docks hum quietly." }],
      },
      dataDir,
    );

    const linked = await linkCharacterToCampaign(
      campaign.id,
      "hero_test",
      player.id,
      dataDir,
    );

    expect(linked?.characterIds).toEqual(["hero_test"]);
  });
});
