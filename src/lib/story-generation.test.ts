import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildStoryGenerationPrompt,
  buildFallbackStory,
  parseStoryGenerationResponse,
} from "./story-generation";

describe("story-generation", () => {
  it("builds a genre-aware generation prompt", () => {
    const prompt = buildStoryGenerationPrompt({
      genre: "detective",
      playerPrompt: "Include a haunted lighthouse",
      heroName: "Mira",
    });

    expect(prompt).toContain("Detective");
    expect(prompt).toContain("Include a haunted lighthouse");
    expect(prompt).toContain("Mira");
    expect(prompt).toContain('"milestones"');
  });

  it("adds a strict retry instruction when requested", () => {
    const prompt = buildStoryGenerationPrompt({
      genre: "detective",
      strict: true,
    });

    expect(prompt).toContain("No reasoning, no Markdown");
  });

  it("parses a valid generated story response", () => {
    const parsed = parseStoryGenerationResponse(
      JSON.stringify({
        title: "Lantern Signal Case",
        hook: "A missing keeper and a blinking lighthouse code",
        setting: "Storm coast observatory",
        openingNarration:
          "Rain needles the cliff road while the lighthouse repeats three slow flashes. What do you do first: inspect the signal log, climb to the lamp room, or question the dockhand?",
        objective: "Decode the lighthouse signal and find the missing keeper",
        milestones: [
          { id: "read-signal-log", label: "Read the signal log" },
          { id: "reach-lamp-room", label: "Reach the lamp room" },
          { id: "find-missing-keeper", label: "Find the missing keeper" },
        ],
        suggestedLength: "medium",
        minTurnsBeforeCompletion: 10,
        starter: "Start Lantern Signal Case. My hero inspects the signal log.",
      }),
      "detective",
    );

    expect(parsed.parseFailed).toBe(false);
    expect(parsed.story?.title).toBe("Lantern Signal Case");
    expect(parsed.story?.milestones).toHaveLength(3);
    expect(parsed.story?.minTurnsBeforeCompletion).toBe(10);
  });

  it("parses qwen-style output with think blocks and markdown fences", () => {
    const parsed = parseStoryGenerationResponse(
      `
I need { milestones: 3 } for a detective story...

\`\`\`json
${JSON.stringify({
  title: "Lantern Signal Case",
  hook: "A missing keeper",
  setting: "Storm coast",
  openingNarration: "Rain needles the cliff. What do you do first?",
  objective: "Find the keeper",
  milestones: [{ id: "find-keeper", label: "Find the keeper" }],
  suggestedLength: "short | medium | long",
  minTurnsBeforeCompletion: 10,
  starter: "Start Lantern Signal Case.",
})}
\`\`\``,
      "detective",
    );

    expect(parsed.parseFailed).toBe(false);
    expect(parsed.story?.title).toBe("Lantern Signal Case");
    expect(parsed.story?.suggestedLength).toBe("short");
  });

  it("returns parseFailed when JSON is missing required fields", () => {
    const parsed = parseStoryGenerationResponse(
      JSON.stringify({ title: "Incomplete" }),
      "exploration",
    );

    expect(parsed.story).toBeNull();
    expect(parsed.parseFailed).toBe(true);
  });

  it("recovers malformed qwen JSON with duplicate quote typos", () => {
    const parsed = parseStoryGenerationResponse(
      `{
  "title": "The Whispering Ruins",
  "hook": "A forgotten temple",
  "setting": "An ancient forest",
  "openingNarration": "Test Hero finds a glowing archway. What do you do first?",
  "objective": "Retrieve the Heartstone",
  "milestones": [{ ""id": "retrieve_heartstone", "label": "Claim the Heartstone" }],
  "suggestedLength": "short",
  "minTurnsBeforeCompletion": 6,
  "starter": "Test Hero steps through the archway."
}`,
      "exploration",
    );

    expect(parsed.story?.title).toBe("The Whispering Ruins");
    expect(parsed.parseFailed).toBe(false);
  });

  it("builds a genre-aware fallback story", () => {
    const story = buildFallbackStory("detective", {
      heroName: "Mira",
      playerPrompt: "a haunted lighthouse",
    });

    expect(story.title).toContain("Detective");
    expect(story.openingNarration).toContain("Mira");
    expect(story.openingNarration).toContain("haunted lighthouse");
    expect(story.milestones.length).toBeGreaterThan(0);
  });
});
