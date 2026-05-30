import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  buyCharacterShopItem,
  enhanceCharacterEquipment,
  equipCharacterItem,
  getCharacter,
  saveCharacter,
  sellCharacterBagItem,
  updateCharacter,
} from "./characters-store";
import { goldFromMonsterDefeat, goldFromTreasure, itemBuyPrice } from "./economy";
import { parseDmResponse, type DmGamePayload } from "./dm-payload";
import { getEffectiveStats, itemStatBonuses } from "./equipment";
import { applyEncounterBonus, applyTurnEffects } from "./game-effects";
import {
  ENCOUNTER_ROLL,
  formatEncounterHint,
  getShopInventory,
  rollRandomEncounter,
  rollTreasureDrop,
} from "./loot";
import { createPlayer } from "./players-store";
import { rollStatBlock } from "./stats";
import type { Campaign, Character } from "./types";

function d20Roll(value: number): () => number {
  return () => (value - 1) / 20;
}

function makeCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    id: "camp_test",
    playerId: "player_test",
    name: "Economy dry run",
    scenarioName: "Runeveil Archive",
    scenarioStarter: "Start.",
    characterIds: ["hero_test"],
    messages: [],
    sceneSummary: "Exploring",
    status: "active",
    checkpoints: [],
    activeMonsters: [
      {
        id: "foe_1",
        name: "Ash Stalker",
        threat: "standard",
        level: 2,
        defeated: false,
      },
    ],
    completionSummary: "",
    completedMilestones: [],
    turnCount: 3,
    objectiveProgress: 10,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function emptyPayload(overrides: Partial<DmGamePayload> = {}): DmGamePayload {
  return {
    narration: "The path continues.",
    damage: 0,
    healing: 0,
    defeatedEnemies: [],
    itemsGranted: [],
    itemsRemoved: [],
    newEnemies: [],
    goldGranted: 0,
    equipmentGranted: [],
    encounterType: null,
    merchantPresent: false,
    blacksmithPresent: false,
    campaignComplete: false,
    completionReason: null,
    milestoneReached: null,
    milestonesReached: [],
    objectiveProgress: null,
    ...overrides,
  };
}

describe("economy integration dry run", () => {
  let dataDir = "";

  afterEach(() => {
    dataDir = "";
  });

  async function createHero(playerId: string, playerName: string) {
    dataDir = dataDir || (await mkdtemp(path.join(os.tmpdir(), "adventure-table-")));
    return saveCharacter(
      {
        playerId,
        playerName,
        characterName: "Mira",
        characterClass: "warrior",
        stats: rollStatBlock("warrior", () => 0.5),
        campaignId: "camp_test",
      },
      dataDir,
    );
  }

  it("grants DM gold, monster defeat gold, and treasure encounter gold with persistence", async () => {
    const player = await createPlayer("Alex", dataDir || undefined);
    dataDir = dataDir || (await mkdtemp(path.join(os.tmpdir(), "adventure-table-")));
    const hero = await createHero(player.id, player.name);
    expect(hero.gold).toBe(0);

    const campaign = makeCampaign({ playerId: player.id, characterIds: [hero.id] });

    const dmGrant = applyTurnEffects(
      hero,
      campaign,
      emptyPayload({ goldGranted: 50 }),
    );
    expect(dmGrant.character.gold).toBe(50);
    expect(dmGrant.summary.goldEarned).toBe(50);

    const afterDefeat = applyTurnEffects(
      dmGrant.character,
      campaign,
      emptyPayload({ defeatedEnemies: ["Ash Stalker"] }),
    );
    const expectedDefeatGold = goldFromMonsterDefeat(hero.level, "standard");
    expect(afterDefeat.character.gold).toBe(50 + expectedDefeatGold);
    expect(afterDefeat.summary.goldEarned).toBe(expectedDefeatGold);

    const treasureEncounter = rollRandomEncounter(
      hero.level,
      d20Roll(ENCOUNTER_ROLL.treasureMax),
    );
    expect(treasureEncounter.type).toBe("treasure");
    const treasureBonus = applyEncounterBonus(
      afterDefeat.character,
      campaign,
      treasureEncounter,
    );
    expect(treasureBonus.character.gold).toBe(
      afterDefeat.character.gold + (treasureEncounter.goldReward ?? 0),
    );
    expect(treasureBonus.notices.some((notice) => notice.includes("gold"))).toBe(true);

    await updateCharacter(
      hero.id,
      {
        gold: treasureBonus.character.gold,
        equipmentBag: treasureBonus.character.equipmentBag,
      },
      player.id,
      dataDir,
    );
    const persisted = await getCharacter(hero.id, player.id, dataDir);
    expect(persisted?.gold).toBe(treasureBonus.character.gold);
    expect(persisted?.gold).toBeGreaterThan(0);
  });

  it("grants equipment loot, equips it, and updates effective stats", async () => {
    const player = await createPlayer("Jordan", dataDir || undefined);
    dataDir = dataDir || (await mkdtemp(path.join(os.tmpdir(), "adventure-table-")));
    const hero = await createHero(player.id, player.name);
    const campaign = makeCampaign({ playerId: player.id, characterIds: [hero.id] });

    const baseMight = getEffectiveStats(hero).might;

    const looted = applyTurnEffects(
      hero,
      campaign,
      emptyPayload({
        equipmentGranted: [
          {
            name: "Signal Blade",
            slot: "weapon",
            rarity: "uncommon",
            statBonuses: { might: 2 },
          },
        ],
      }),
    );
    expect(looted.character.equipmentBag).toHaveLength(1);
    expect(looted.summary.equipmentAdded[0]?.name).toBe("Signal Blade");

    await updateCharacter(
      hero.id,
      { equipmentBag: looted.character.equipmentBag },
      player.id,
      dataDir,
    );

    const equipped = await equipCharacterItem(
      hero.id,
      looted.character.equipmentBag[0]!.id,
      player.id,
      dataDir,
    );
    expect(equipped.error).toBeUndefined();
    expect(equipped.character?.equipment.weapon?.name).toBe("Signal Blade");

    const effective = getEffectiveStats(equipped.character!);
    expect(effective.might).toBe(baseMight + 2);
  });

  it("rolls treasure drops with occasional gear", () => {
    const goldOnly = rollTreasureDrop(3, () => 0.1);
    expect(goldOnly.gold).toBeGreaterThanOrEqual(goldFromTreasure(3));
    expect(goldOnly.equipment).toBeUndefined();

    let calls = 0;
    const gearDrop = rollTreasureDrop(3, () => {
      calls += 1;
      if (calls === 1) return 0.5;
      if (calls === 2) return 0.95;
      return 0.1;
    });
    expect(gearDrop.equipment).toBeDefined();
    expect(gearDrop.equipment?.slot).toBeTruthy();
  });

  it("buys and sells shop gear through the character store", async () => {
    const player = await createPlayer("Sam", dataDir || undefined);
    dataDir = dataDir || (await mkdtemp(path.join(os.tmpdir(), "adventure-table-")));
    const hero = await createHero(player.id, player.name);
    const shopItem = getShopInventory("Runeveil Archive")[0]!;
    const price = itemBuyPrice(shopItem);

    await updateCharacter(hero.id, { gold: 100 }, player.id, dataDir);

    const bought = await buyCharacterShopItem(hero.id, shopItem, player.id, dataDir);
    expect(bought.error).toBeUndefined();
    expect(bought.character?.gold).toBe(100 - price);
    expect(bought.character?.equipmentBag.some((item) => item.name === shopItem.name)).toBe(
      true,
    );

    const lootInBag = bought.character!.equipmentBag.find(
      (item) => item.name === shopItem.name,
    )!;
    const sold = await sellCharacterBagItem(
      hero.id,
      lootInBag.id,
      player.id,
      dataDir,
    );
    expect(sold.error).toBeUndefined();
    expect(sold.goldEarned).toBeGreaterThan(0);
    expect(sold.character?.gold).toBe(100 - price + sold.goldEarned!);
    expect(
      sold.character?.equipmentBag.some((item) => item.id === lootInBag.id),
    ).toBe(false);

    const reloaded = await getCharacter(hero.id, player.id, dataDir);
    expect(reloaded?.gold).toBe(sold.character?.gold);
  });

  it("enhances equipped gear at the blacksmith and improves stat bonuses", async () => {
    const player = await createPlayer("Riley", dataDir || undefined);
    dataDir = dataDir || (await mkdtemp(path.join(os.tmpdir(), "adventure-table-")));
    const hero = await createHero(player.id, player.name);

    const weapon = {
      id: "gear_weapon",
      name: "Old Blade",
      slot: "weapon" as const,
      statBonuses: { might: 1 },
      rarity: "common" as const,
      enhancementLevel: 0,
    };

    await updateCharacter(
      hero.id,
      {
        gold: 100,
        equipment: { weapon },
      },
      player.id,
      dataDir,
    );

    const beforeStats = itemStatBonuses(weapon);
    expect(beforeStats.might).toBe(1);

    const enhanced = await enhanceCharacterEquipment(
      hero.id,
      "weapon",
      player.id,
      dataDir,
    );
    expect(enhanced.error).toBeUndefined();
    expect(enhanced.cost).toBeGreaterThan(0);
    expect(enhanced.character?.gold).toBe(100 - enhanced.cost!);
    expect(enhanced.character?.equipment.weapon?.enhancementLevel).toBe(1);

    const afterStats = itemStatBonuses(enhanced.character!.equipment.weapon!);
    expect(afterStats.might).toBe(2);

    const persisted = await getCharacter(hero.id, player.id, dataDir);
    expect(persisted?.equipment.weapon?.enhancementLevel).toBe(1);
    expect(persisted?.gold).toBe(enhanced.character?.gold);
  });

  it("surfaces merchant and blacksmith presence from DM JSON", () => {
    const merchantParsed = parseDmResponse(
      JSON.stringify({
        narration: "A trader opens their pack.",
        encounterType: "merchant",
      }),
    );
    expect(merchantParsed.payload.merchantPresent).toBe(true);
    expect(merchantParsed.payload.encounterType).toBe("merchant");

    const smithParsed = parseDmResponse(
      JSON.stringify({
        narration: "Sparks fly in the forge.",
        blacksmithPresent: true,
      }),
    );
    expect(smithParsed.payload.blacksmithPresent).toBe(true);

    const hero: Character = {
      id: "hero_test",
      playerId: "player_test",
      playerName: "Alex",
      characterName: "Mira",
      characterClass: "warrior",
      level: 2,
      experience: 0,
      stats: rollStatBlock("warrior", () => 0.5),
      currentHp: 12,
      maxHp: 12,
      inventory: [],
      gold: 0,
      equipment: {},
      equipmentBag: [],
      isDead: false,
      campaignId: "camp_test",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const applied = applyTurnEffects(hero, makeCampaign(), merchantParsed.payload);
    expect(applied.summary.merchantPresent).toBe(true);
  });

  it("rolls merchant random encounters and hints the player to open the shop", () => {
    const encounter = rollRandomEncounter(2, d20Roll(ENCOUNTER_ROLL.merchantMax));
    expect(encounter.type).toBe("merchant");
    expect(formatEncounterHint(encounter)).toContain("merchant");

    const bonus = applyEncounterBonus(
      {
        id: "hero",
        playerId: "p",
        playerName: "Alex",
        characterName: "Mira",
        characterClass: "warrior",
        level: 2,
        experience: 0,
        stats: rollStatBlock("warrior", () => 0.5),
        currentHp: 12,
        maxHp: 12,
        inventory: [],
        gold: 10,
        equipment: {},
        equipmentBag: [],
        isDead: false,
        campaignId: "camp_test",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      makeCampaign(),
      encounter,
    );
    expect(bonus.notices.join(" ")).toMatch(/merchant/i);
  });

  it("keeps generic shop stock affordable once heroes earn early loot", () => {
    const stock = getShopInventory();
    expect(stock.length).toBeGreaterThan(0);
    const cheapest = Math.min(...stock.map((item) => itemBuyPrice(item)));
    const level1DefeatGold = goldFromMonsterDefeat(1, "standard");
    expect(level1DefeatGold).toBeLessThan(cheapest);
    expect(level1DefeatGold + goldFromTreasure(1)).toBeGreaterThanOrEqual(cheapest);
  });
});
