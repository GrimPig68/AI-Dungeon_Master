import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPlayer } from "@/lib/players-store";
import { PATCH } from "./[id]/route";
import { GET, POST } from "./route";

describe("/api/campaigns", () => {
  let dataDir = "";

  afterEach(() => {
    vi.unstubAllEnvs();
    dataDir = "";
  });

  it("creates, lists, and patches campaigns", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    vi.stubEnv("DATA_DIR", dataDir);
    const player = await createPlayer("Test Player", dataDir);

    const createResponse = await POST(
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

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as {
      campaign: { id: string };
    };

    const patchResponse = await PATCH(
      new Request(`http://localhost/api/campaigns/${created.campaign.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          playerId: player.id,
          messages: [
            { speaker: "dm", text: "The docks hum quietly." },
            { speaker: "player", text: "I study the star chart." },
          ],
          sceneSummary: "At the harbor docks",
        }),
      }),
      { params: Promise.resolve({ id: created.campaign.id }) },
    );

    const patched = (await patchResponse.json()) as {
      campaign: { sceneSummary: string };
    };
    expect(patched.campaign.sceneSummary).toBe("At the harbor docks");

    const listResponse = await GET(
      new Request(`http://localhost/api/campaigns?playerId=${player.id}`),
    );
    const listed = (await listResponse.json()) as {
      campaigns: { id: string }[];
    };
    expect(listed.campaigns[0]?.id).toBe(created.campaign.id);
  });
});
