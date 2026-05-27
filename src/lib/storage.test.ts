import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readJsonFile, writeJsonFile } from "./storage";

describe("storage", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
  });

  it("reads and writes JSON files", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    await writeJsonFile("characters.json", [{ id: "hero_1" }], dataDir);
    const loaded = await readJsonFile<{ id: string }[]>(
      "characters.json",
      [],
      dataDir,
    );

    expect(loaded).toEqual([{ id: "hero_1" }]);
    const raw = await readFile(path.join(dataDir, "characters.json"), "utf8");
    expect(raw).toContain('"hero_1"');
  });

  it("returns fallback when file is missing", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const loaded = await readJsonFile("campaigns.json", [], dataDir);
    expect(loaded).toEqual([]);
  });
});
