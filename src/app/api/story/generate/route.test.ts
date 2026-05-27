import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

describe("POST /api/story/generate", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns a parsed generated story from Ollama", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          response: JSON.stringify({
            title: "Veil of Ember Keys",
            hook: "Living runes rearrange inside a sealed archive",
            setting: "Violet-lit rune archive",
            openingNarration:
              "The archive breathes violet light as rune gates unlock. What do you do first?",
            objective: "Uncover why the apprentices vanished",
            milestones: [
              { id: "find-rune-clue", label: "Find the first rune clue" },
              { id: "seal-archive-gates", label: "Seal the archive gates" },
            ],
            suggestedLength: "medium",
            minTurnsBeforeCompletion: 10,
            starter: "Start Veil of Ember Keys. My hero studies the rune gates.",
          }),
        }),
      ),
    );

    const response = await POST(
      new Request("http://localhost/api/story/generate", {
        method: "POST",
        body: JSON.stringify({
          genre: "mystery-sorcery",
          playerPrompt: "Include a whispering ledger",
        }),
      }),
    );

    const data = (await response.json()) as {
      story?: { title: string; openingNarration: string };
      parseFailed?: boolean;
      fallbackUsed?: boolean;
    };

    expect(response.status).toBe(200);
    expect(data.story?.title).toBe("Veil of Ember Keys");
    expect(data.story?.openingNarration).toContain("archive breathes");
    expect(data.parseFailed).toBe(false);
    expect(data.fallbackUsed).toBe(false);
  });

  it("parses qwen-style fenced output from Ollama", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          response: `\`\`\`json
${JSON.stringify({
  title: "Clockwork Casefile",
  hook: "A brass automaton holds the only clue",
  setting: "Rain-slick canal district",
  openingNarration: "Steam hisses from a broken courier bot. What do you do first?",
  objective: "Recover the stolen signal core",
  milestones: [{ id: "trace-bot", label: "Trace the courier bot" }],
  suggestedLength: "medium",
  minTurnsBeforeCompletion: 8,
  starter: "Start Clockwork Casefile.",
})}
\`\`\``,
        }),
      ),
    );

    const response = await POST(
      new Request("http://localhost/api/story/generate", {
        method: "POST",
        body: JSON.stringify({ genre: "detective" }),
      }),
    );

    expect(response.status).toBe(200);
    const data = (await response.json()) as { story?: { title: string } };
    expect(data.story?.title).toBe("Clockwork Casefile");
  });

  it("recovers malformed JSON with duplicate quote typos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          response: `{
  "title": "The Whispering Ruins",
  "hook": "A forgotten temple holds the key to an ancient mystery.",
  "setting": "An ancient forest",
  "openingNarration": "Test Hero finds a glowing archway. What do you do first?",
  "objective": "Retrieve the Heartstone",
  "milestones": [
    { "id": "enter_ruins", "label": "Enter the ruins" },
    { ""id": "retrieve_heartstone", "label": "Claim the Heartstone" }
  ],
  "suggestedLength": "short",
  "minTurnsBeforeCompletion": 6,
  "starter": "Test Hero steps through the archway."
}`,
        }),
      ),
    );

    const response = await POST(
      new Request("http://localhost/api/story/generate", {
        method: "POST",
        body: JSON.stringify({ genre: "exploration" }),
      }),
    );

    const data = (await response.json()) as {
      story?: { title: string };
      parseFailed?: boolean;
    };

    expect(response.status).toBe(200);
    expect(data.story?.title).toBe("The Whispering Ruins");
    expect(data.parseFailed).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("uses a template fallback when Ollama response cannot be parsed after retries", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          Response.json({
            response: "The hero enters a foggy harbor and waits for inspiration.",
          }),
        ),
      ),
    );

    const response = await POST(
      new Request("http://localhost/api/story/generate", {
        method: "POST",
        body: JSON.stringify({ genre: "exploration", heroName: "Mira" }),
      }),
    );

    const data = (await response.json()) as {
      story?: { title: string; starter: string };
      fallbackUsed?: boolean;
    };

    expect(response.status).toBe(200);
    expect(data.fallbackUsed).toBe(true);
    expect(data.story?.title).toContain("Exploration");
    expect(data.story?.starter).toContain("Mira");
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("returns 503 when Ollama is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const response = await POST(
      new Request("http://localhost/api/story/generate", {
        method: "POST",
        body: JSON.stringify({ genre: "sci-fi" }),
      }),
    );

    const data = (await response.json()) as { error?: string; errorCode?: string };

    expect(response.status).toBe(503);
    expect(data.error).toContain("Ollama");
    expect(data.errorCode).toBe("ollama_unreachable");
  });

  it("rejects invalid genres", async () => {
    const response = await POST(
      new Request("http://localhost/api/story/generate", {
        method: "POST",
        body: JSON.stringify({ genre: "invalid-genre" }),
      }),
    );

    expect(response.status).toBe(400);
  });
});
