import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  awardExperience,
  deleteCharacter,
  levelUpCharacter,
  listCharacters,
  saveCharacter,
  updateCharacter,
} from "./characters-store";
import { xpToNextLevel } from "./experience";
import { createPlayer } from "./players-store";
import { rollStatBlock } from "./stats";
import { writeJsonFile } from "./storage";

describe("characters-store", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
  });

  it("saves and lists characters", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Alex", dataDir);
    const saved = await saveCharacter(
      {
        playerId: player.id,
        playerName: "Alex",
        characterName: "Mira",
        characterClass: "ranger",
        stats: rollStatBlock("ranger", () => 0.99),
        campaignId: "camp_test",
      },
      dataDir,
    );

    const characters = await listCharacters(player.id, dataDir);
    expect(characters).toHaveLength(1);
    expect(characters[0]?.id).toBe(saved.id);
    expect(characters[0]?.characterName).toBe("Mira");
    expect(characters[0]?.level).toBe(1);
    expect(characters[0]?.experience).toBe(0);
    expect(characters[0]?.maxHp).toBeGreaterThan(0);
    expect(characters[0]?.currentHp).toBe(characters[0]?.maxHp);
    expect(characters[0]?.inventory).toEqual([]);
    expect(characters[0]?.gold).toBe(0);
    expect(characters[0]?.equipment).toEqual({});
    expect(characters[0]?.equipmentBag).toEqual([]);
    expect(characters[0]?.campaignId).toBe("camp_test");
    await expect(deleteCharacter(saved.id, player.id, dataDir)).resolves.toBe(true);
    await expect(listCharacters(player.id, dataDir)).resolves.toEqual([]);
  });

  it("normalizes legacy role fields when loading characters", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Sam", dataDir);
    await writeJsonFile(
      "characters.json",
      [
        {
          id: "hero_legacy",
          playerId: player.id,
          playerName: "Sam",
          characterName: "Quinn",
          role: "Scout",
          stats: rollStatBlock("ranger", () => 0.5),
          campaignId: "camp_test",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      dataDir,
    );

    const characters = await listCharacters(player.id, dataDir);
    expect(characters[0]?.characterClass).toBe("ranger");
    expect(characters[0]?.level).toBe(1);
    expect(characters[0]?.experience).toBe(0);
  });

  it("levels up a character and defaults missing level to 1", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Alex", dataDir);
    const saved = await saveCharacter(
      {
        playerId: player.id,
        playerName: "Alex",
        characterName: "Mira",
        characterClass: "warrior",
        stats: {
          might: 14,
          agility: 12,
          grit: 11,
          wits: 10,
          insight: 10,
          spirit: 10,
        },
        campaignId: "camp_test",
      },
      dataDir,
    );

    const leveled = await levelUpCharacter(saved.id, "might", {
      dataDir,
      playerId: player.id,
    });
    expect(leveled).toBeNull();

    await awardExperience(saved.id, xpToNextLevel(saved.level), player.id, dataDir);
    const leveledAfterXp = await levelUpCharacter(saved.id, "might", {
      dataDir,
      playerId: player.id,
    });
    expect(leveledAfterXp?.level).toBe(2);
    expect(leveledAfterXp?.stats.might).toBe(16);
    expect(leveledAfterXp?.maxHp).toBeGreaterThan(saved.maxHp);
    expect(leveledAfterXp?.experience).toBe(0);

    const damaged = await updateCharacter(
      leveledAfterXp!.id,
      { currentHp: 3 },
      player.id,
      dataDir,
    );
    await awardExperience(damaged!.id, xpToNextLevel(damaged!.level), player.id, dataDir);
    const leveledAgain = await levelUpCharacter(damaged!.id, "grit", {
      dataDir,
      playerId: player.id,
    });
    expect(leveledAgain?.currentHp).toBe(leveledAgain?.maxHp);

    await writeJsonFile(
      "characters.json",
      [
        {
          id: "hero_legacy_level",
          playerId: player.id,
          playerName: "Sam",
          characterName: "Quinn",
          characterClass: "mage",
          stats: {
            might: 10,
            agility: 10,
            grit: 10,
            wits: 12,
            insight: 10,
            spirit: 10,
          },
          campaignId: "camp_test",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      dataDir,
    );

    const legacy = await listCharacters(player.id, dataDir);
    expect(legacy.find((character) => character.id === "hero_legacy_level")?.level).toBe(1);
    expect(
      legacy.find((character) => character.id === "hero_legacy_level")?.experience,
    ).toBe(0);
  });

  it("awards experience and keeps overflow after leveling up", async () => {
    dataDir = await mkdtemp(path.join(os.tmpdir(), "adventure-table-"));
    const player = await createPlayer("Alex", dataDir);
    const saved = await saveCharacter(
      {
        playerId: player.id,
        playerName: "Alex",
        characterName: "Mira",
        characterClass: "warrior",
        stats: {
          might: 14,
          agility: 12,
          grit: 11,
          wits: 10,
          insight: 10,
          spirit: 10,
        },
        campaignId: "camp_test",
      },
      dataDir,
    );

    const withXp = await awardExperience(saved.id, 130, player.id, dataDir);
    expect(withXp?.experience).toBe(130);

    const leveled = await levelUpCharacter(saved.id, "might", {
      dataDir,
      playerId: player.id,
    });
    expect(leveled?.level).toBe(2);
    expect(leveled?.experience).toBe(30);
  });
});
