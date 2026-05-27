import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { xpToNextLevel } from "@/lib/experience";
import { createPlayer } from "@/lib/players-store";
import { rollStatBlock } from "@/lib/stats";
import { PATCH } from "./route";

describe("PATCH /api/characters/[id]", () => {
  let dataDir = "";

  afterEach(() => {
    vi.unstubAllEnvs();
    dataDir = "";
  });

  it("awards experience and levels up when enough XP is earned", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    vi.stubEnv("DATA_DIR", dataDir);
    const player = await createPlayer("Jordan", dataDir);

    const createResponse = await import("../route").then(({ POST }) =>
      POST(
        new Request("http://localhost/api/characters", {
          method: "POST",
          body: JSON.stringify({
            playerId: player.id,
            playerName: "Jordan",
            characterName: "Kellan",
            characterClass: "mage",
            campaignId: "camp_test",
            stats: rollStatBlock("mage", () => 0.5),
          }),
        }),
      ),
    );
    const created = (await createResponse.json()) as {
      character: { id: string; level: number };
    };

    const awardResponse = await PATCH(
      new Request("http://localhost/api/characters/test", {
        method: "PATCH",
        body: JSON.stringify({ playerId: player.id, addExperience: 25 }),
      }),
      { params: Promise.resolve({ id: created.character.id }) },
    );
    expect(awardResponse.status).toBe(200);
    const awarded = (await awardResponse.json()) as {
      character: { experience: number };
    };
    expect(awarded.character.experience).toBe(25);

    const threshold = xpToNextLevel(created.character.level);
    await PATCH(
      new Request("http://localhost/api/characters/test", {
        method: "PATCH",
        body: JSON.stringify({
          playerId: player.id,
          addExperience: threshold - 25,
        }),
      }),
      { params: Promise.resolve({ id: created.character.id }) },
    );

    const levelResponse = await PATCH(
      new Request("http://localhost/api/characters/test", {
        method: "PATCH",
        body: JSON.stringify({
          playerId: player.id,
          levelUp: { statKey: "wits" },
        }),
      }),
      { params: Promise.resolve({ id: created.character.id }) },
    );
    expect(levelResponse.status).toBe(200);
    const leveled = (await levelResponse.json()) as {
      character: { level: number; experience: number; stats: { wits: number } };
    };
    expect(leveled.character.level).toBe(2);
    expect(leveled.character.experience).toBe(0);
    expect(leveled.character.stats.wits).toBeGreaterThan(10);
  });
});
