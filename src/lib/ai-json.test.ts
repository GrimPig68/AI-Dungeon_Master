import { describe, expect, it } from "vitest";
import {
  extractJsonBlock,
  parseJsonRecord,
  repairModelJson,
  stripModelPreamble,
  summarizeModelResponse,
} from "./ai-json";

describe("ai-json", () => {
  it("strips qwen think blocks before parsing", () => {
    const raw = `
I should create { milestones: 3 } for mystery genre...

{"title":"Lantern Signal Case","objective":"Find the keeper"}`;

    expect(stripModelPreamble(raw)).toContain('"title":"Lantern Signal Case"');
    expect(parseJsonRecord(raw)?.title).toBe("Lantern Signal Case");
  });

  it("extracts markdown fenced JSON", () => {
    const raw = "Here is the adventure:\n```json\n{\"title\":\"Veil of Keys\"}\n```";
    expect(extractJsonBlock(raw)).toBe('{"title":"Veil of Keys"}');
  });

  it("chooses a valid JSON object when prose contains braces", () => {
    const raw = `Planning { genre: detective } first.
{"title":"Lantern Signal Case","objective":"Find the keeper"}`;
    expect(parseJsonRecord(raw)?.title).toBe("Lantern Signal Case");
  });

  it("accepts trailing commas in model JSON", () => {
    const raw = '{"title":"Lantern Signal Case","objective":"Find the keeper",}';
    expect(parseJsonRecord(raw)?.title).toBe("Lantern Signal Case");
  });

  it("repairs duplicate-quote key typos from qwen output", () => {
    const raw = `{
  "title": "The Whispering Ruins",
  "objective": "Retrieve the Heartstone",
  "openingNarration": "Test Hero finds a glowing archway.",
  "milestones": [{ ""id": "retrieve_heartstone", "label": "Claim the Heartstone" }]
}`;

    expect(repairModelJson(raw)).toContain('"id": "retrieve_heartstone"');
    expect(parseJsonRecord(raw)?.title).toBe("The Whispering Ruins");
  });

  it("summarizes raw responses for server logs", () => {
    expect(summarizeModelResponse("  hello   world  ", 8)).toBe("hello wo…");
    expect(summarizeModelResponse("")).toBe("(empty response)");
  });
});
