import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createCampaign, getCampaign, listCampaigns } from "./campaigns-store";
import { listCharacters, saveCharacter } from "./characters-store";
import { createPlayer, listPlayers } from "./players-store";
import { rollStatBlock } from "./stats";

describe("players-store", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
  });

  it("creates and lists player profiles", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const dad = await createPlayer("Dad", dataDir);
    const alex = await createPlayer("Alex", dataDir);

    const players = await listPlayers(dataDir);
    expect(players.map((player) => player.name)).toEqual(["Dad", "Alex"]);
    expect(players.find((player) => player.id === dad.id)?.name).toBe("Dad");
    expect(players.find((player) => player.id === alex.id)?.name).toBe("Alex");
  });
});

describe("player isolation", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
  });

  it("keeps campaigns and characters isolated per player", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const playerA = await createPlayer("Dad", dataDir);
    const playerB = await createPlayer("Alex", dataDir);

    const campaignA = await createCampaign(
      {
        playerId: playerA.id,
        name: "Dad's Run",
        scenarioName: "Moonshiver Manor",
        scenarioStarter: "Start.",
        messages: [{ speaker: "dm", text: "Rain taps the porch." }],
      },
      dataDir,
    );
    const campaignB = await createCampaign(
      {
        playerId: playerB.id,
        name: "Alex's Run",
        scenarioName: "Starlit Comet Harbor",
        scenarioStarter: "Start.",
        messages: [{ speaker: "dm", text: "The docks hum quietly." }],
      },
      dataDir,
    );

    await saveCharacter(
      {
        playerId: playerA.id,
        playerName: "Dad",
        characterName: "Thorn",
        characterClass: "warrior",
        stats: rollStatBlock("warrior", () => 0.99),
        campaignId: campaignA.id,
      },
      dataDir,
    );
    await saveCharacter(
      {
        playerId: playerB.id,
        playerName: "Alex",
        characterName: "Mira",
        characterClass: "ranger",
        stats: rollStatBlock("ranger", () => 0.99),
        campaignId: campaignB.id,
      },
      dataDir,
    );

    const dadCampaigns = await listCampaigns(playerA.id, dataDir);
    const alexCampaigns = await listCampaigns(playerB.id, dataDir);
    expect(dadCampaigns).toHaveLength(1);
    expect(dadCampaigns[0]?.name).toBe("Dad's Run");
    expect(alexCampaigns).toHaveLength(1);
    expect(alexCampaigns[0]?.name).toBe("Alex's Run");

    const dadCharacters = await listCharacters(playerA.id, dataDir);
    const alexCharacters = await listCharacters(playerB.id, dataDir);
    expect(dadCharacters).toHaveLength(1);
    expect(dadCharacters[0]?.characterName).toBe("Thorn");
    expect(alexCharacters).toHaveLength(1);
    expect(alexCharacters[0]?.characterName).toBe("Mira");

    expect(await getCampaign(campaignB.id, playerA.id, dataDir)).toBeNull();
    expect(await getCampaign(campaignA.id, playerB.id, dataDir)).toBeNull();
  });
});
