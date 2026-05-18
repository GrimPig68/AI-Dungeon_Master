import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

describe("POST /api/dm", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends a kid-safe prompt to Ollama and returns the DM response", async () => {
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
    });
    expect(body.prompt).toContain("kid-safe Dungeon Master");
    expect(body.prompt).toContain("I look behind the moonberry bush.");
    expect(body.prompt).toContain("No graphic violence");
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
