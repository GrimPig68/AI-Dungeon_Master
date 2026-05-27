import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

describe("POST /api/dm", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends an age-appropriate prompt to Ollama and returns the DM response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        response: "A friendly owl offers you a glowing map.",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("OLLAMA_MODEL", "test-model");

    const response = await POST(
      new Request("http://localhost/api/dm", {
        method: "POST",
        body: JSON.stringify({ action: "I look behind the moonberry bush." }),
      }),
    );

    await expect(response.json()).resolves.toEqual({
      response: "A friendly owl offers you a glowing map.",
      gameEffects: expect.objectContaining({
        narration: "A friendly owl offers you a glowing map.",
        damage: 0,
      }),
      parseFailed: true,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:11434/api/generate",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "test-model",
      stream: false,
      keep_alive: "30m",
    });
    expect(body.prompt).toContain("age-appropriate Dungeon Master");
    expect(body.prompt).toContain("I look behind the moonberry bush.");
    expect(body.prompt).toContain("Respond ONLY with valid JSON");
  });

  it("returns plain prose when Ollama wraps narration in Markdown emphasis", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          response:
            "*The door creaks open.*\n\n**What do you do next?**\n\nA cipher shows 3 * 4 stars.",
        }),
      ),
    );

    const response = await POST(
      new Request("http://localhost/api/dm", {
        method: "POST",
        body: JSON.stringify({ action: "I inspect the door." }),
      }),
    );

    await expect(response.json()).resolves.toEqual({
      response:
        "The door creaks open.\n\nWhat do you do next?\n\nA cipher shows 3 * 4 stars.",
      gameEffects: expect.objectContaining({
        narration:
          "The door creaks open.\n\nWhat do you do next?\n\nA cipher shows 3 * 4 stars.",
      }),
      parseFailed: true,
    });
  });

  it("returns a friendly error when Ollama is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    const response = await POST(
      new Request("http://localhost/api/dm", {
        method: "POST",
        body: JSON.stringify({ action: "I wave at the dragon." }),
      }),
    );

    await expect(response.json()).resolves.toEqual({
      error:
        "I could not reach Ollama. Please make sure Ollama is running, then try again.",
    });
    expect(response.status).toBe(503);
  });
});
