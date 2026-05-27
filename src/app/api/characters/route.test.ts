import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { linkCharacterToCampaign } from "@/lib/campaigns-store";
import { saveCharacter } from "@/lib/characters-store";
import { createPlayer } from "@/lib/players-store";
import { POST as createCampaign } from "../campaigns/route";
import { GET, POST } from "./route";

describe("/api/characters", () => {
  let dataDir = "";

  afterEach(async () => {
    vi.unstubAllEnvs();
    dataDir = "";
  });

  it("lists and creates campaign-bound characters", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    vi.stubEnv("DATA_DIR", dataDir);
    const player = await createPlayer("Jordan", dataDir);

    const campaignResponse = await createCampaign(
      new Request("http://localhost/api/campaigns", {
        method: "POST",
        body: JSON.stringify({
          playerId: player.id,
          name: "Harbor Run",
          scenarioName: "Starlit Comet Harbor",
          scenarioStarter: "Start Starlit Comet Harbor.",
          messages: [{ speaker: "dm", text: "The docks hum quietly." }],
        }),
      }),
    );
    const campaign = (await campaignResponse.json()) as {
      campaign: { id: string };
    };

    const createResponse = await POST(
      new Request("http://localhost/api/characters", {
        method: "POST",
        body: JSON.stringify({
          playerId: player.id,
          playerName: "Jordan",
          characterName: "Kellan",
          characterClass: "mage",
          campaignId: campaign.campaign.id,
          stats: {
            might: 12,
            agility: 14,
            grit: 11,
            wits: 15,
            insight: 13,
            spirit: 10,
          },
        }),
      }),
    );

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as {
      character: { id: string; characterName: string; campaignId: string };
    };
    expect(created.character.characterName).toBe("Kellan");
    expect(created.character.campaignId).toBe(campaign.campaign.id);

    const listResponse = await GET(
      new Request(
        `http://localhost/api/characters?playerId=${player.id}&campaignId=${campaign.campaign.id}`,
      ),
    );
    const listed = (await listResponse.json()) as {
      characters: { id: string }[];
    };
    expect(listed.characters).toHaveLength(1);
    expect(listed.characters[0]?.id).toBe(created.character.id);
  });

  it("creates player-level heroes without a campaign", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    vi.stubEnv("DATA_DIR", dataDir);
    const player = await createPlayer("Jordan", dataDir);

    const createResponse = await POST(
      new Request("http://localhost/api/characters", {
        method: "POST",
        body: JSON.stringify({
          playerId: player.id,
          playerName: "Jordan",
          characterName: "Rook",
          characterClass: "warrior",
          stats: {
            might: 14,
            agility: 12,
            grit: 12,
            wits: 10,
            insight: 10,
            spirit: 10,
          },
        }),
      }),
    );

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as {
      character: { id: string; characterName: string; campaignId: string | null };
    };
    expect(created.character.characterName).toBe("Rook");
    expect(created.character.campaignId).toBeNull();

    const listResponse = await GET(
      new Request(`http://localhost/api/characters?playerId=${player.id}`),
    );
    const listed = (await listResponse.json()) as {
      characters: { id: string }[];
    };
    expect(listed.characters).toHaveLength(1);
    expect(listed.characters[0]?.id).toBe(created.character.id);
  });

  it("lists player-level heroes linked on the campaign", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    vi.stubEnv("DATA_DIR", dataDir);
    const player = await createPlayer("Jordan", dataDir);

    const campaignResponse = await createCampaign(
      new Request("http://localhost/api/campaigns", {
        method: "POST",
        body: JSON.stringify({
          playerId: player.id,
          name: "Harbor Run",
          scenarioName: "Starlit Comet Harbor",
          scenarioStarter: "Start Starlit Comet Harbor.",
          messages: [{ speaker: "dm", text: "The docks hum quietly." }],
        }),
      }),
    );
    const campaign = (await campaignResponse.json()) as {
      campaign: { id: string };
    };

    const hero = await saveCharacter({
      playerId: player.id,
      playerName: "Jordan",
      characterName: "Rook",
      characterClass: "warrior",
      stats: {
        might: 14,
        agility: 12,
        grit: 12,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
      campaignId: null,
    });
    await linkCharacterToCampaign(campaign.campaign.id, hero.id, player.id);

    const listResponse = await GET(
      new Request(
        `http://localhost/api/characters?playerId=${player.id}&campaignId=${campaign.campaign.id}`,
      ),
    );
    const listed = (await listResponse.json()) as {
      characters: { id: string }[];
    };
    expect(listed.characters).toHaveLength(1);
    expect(listed.characters[0]?.id).toBe(hero.id);
  });
});
