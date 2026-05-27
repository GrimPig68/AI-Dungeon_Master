import { resolveCharacterClass } from "./classes";
import {
  buyShopItem,
  normalizeGold,
  payForEnhancement,
  sellBagItem,
} from "./economy";
import {
  equipItem,
  normalizeCharacterEquipment,
  normalizeEquipmentBag,
  unequipItem,
} from "./equipment";
import {
  isReadyToLevelUp,
  normalizeExperience,
  xpToNextLevel,
} from "./experience";
import { maxHpForCharacter } from "./hit-points";
import { createId } from "./id";
import { ensurePlayerMigration } from "./players-store";
import {
  applyLevelUpStat,
  canApplyLevelUpStat,
  levelUpStatGain,
  STARTING_LEVEL,
} from "./stats";
import { readJsonFile, writeJsonFile } from "./storage";
import type { Character, EquipmentItem, EquipmentSlot, InventoryItem, StatBlock } from "./types";

const FILE_NAME = "characters.json";

function normalizeLevel(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return STARTING_LEVEL;
  }

  return Math.max(STARTING_LEVEL, Math.floor(value));
}

function normalizeInventory(value: unknown): InventoryItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry): InventoryItem | null => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const name = typeof record.name === "string" ? record.name.trim() : "";
      if (!name) {
        return null;
      }

      const quantity =
        typeof record.quantity === "number" && Number.isFinite(record.quantity)
          ? Math.max(1, Math.floor(record.quantity))
          : 1;

      return {
        id: typeof record.id === "string" ? record.id : createId("item"),
        name,
        description:
          typeof record.description === "string"
            ? record.description.trim() || undefined
            : undefined,
        quantity,
      };
    })
    .filter((item): item is InventoryItem => item !== null);
}

function normalizeCharacter(raw: unknown): Character {
  const record = raw as Record<string, unknown>;
  const legacyRole =
    typeof record.role === "string" ? record.role.trim() : "";
  const characterClass =
    typeof record.characterClass === "string"
      ? record.characterClass.trim()
      : legacyRole;
  const resolvedClass = resolveCharacterClass(characterClass || "warrior");
  const level = normalizeLevel(record.level);
  const stats = record.stats as StatBlock;
  const maxHp =
    typeof record.maxHp === "number" && Number.isFinite(record.maxHp)
      ? Math.max(1, Math.floor(record.maxHp))
      : maxHpForCharacter(resolvedClass, level, stats);
  const currentHp =
    typeof record.currentHp === "number" && Number.isFinite(record.currentHp)
      ? Math.max(0, Math.min(Math.floor(record.currentHp), maxHp))
      : maxHp;
  const isDead =
    record.isDead === true || currentHp <= 0;

  return {
    id: String(record.id ?? ""),
    playerId: String(record.playerId ?? ""),
    playerName: String(record.playerName ?? ""),
    characterName: String(record.characterName ?? ""),
    characterClass: resolvedClass,
    level,
    experience: normalizeExperience(record.experience),
    stats,
    maxHp,
    currentHp: isDead ? 0 : currentHp,
    inventory: normalizeInventory(record.inventory),
    gold: normalizeGold(record.gold),
    equipment: normalizeCharacterEquipment(record.equipment),
    equipmentBag: normalizeEquipmentBag(record.equipmentBag),
    isDead,
    campaignId:
      typeof record.campaignId === "string" ? record.campaignId : null,
    createdAt: String(record.createdAt ?? ""),
    updatedAt: String(record.updatedAt ?? ""),
  };
}

function matchesPlayer(character: Character, playerId?: string): boolean {
  return !playerId || character.playerId === playerId;
}

export async function listCharacters(
  playerId?: string,
  dataDir?: string,
): Promise<Character[]> {
  await ensurePlayerMigration(dataDir);
  const characters = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  return characters
    .map(normalizeCharacter)
    .filter((character) => matchesPlayer(character, playerId));
}

export async function getCharacter(
  id: string,
  playerId?: string,
  dataDir?: string,
): Promise<Character | null> {
  const characters = await listCharacters(undefined, dataDir);
  const character = characters.find((entry) => entry.id === id) ?? null;
  if (!character || !matchesPlayer(character, playerId)) {
    return null;
  }
  return character;
}

export async function listCharactersForCampaign(
  campaignId: string,
  playerId?: string,
  dataDir?: string,
): Promise<Character[]> {
  const characters = await listCharacters(playerId, dataDir);
  return characters.filter((character) => character.campaignId === campaignId);
}

export async function saveCharacter(
  input: {
    playerId: string;
    playerName: string;
    characterName: string;
    characterClass: string;
    stats: StatBlock;
    campaignId?: string | null;
  },
  dataDir?: string,
): Promise<Character> {
  const now = new Date().toISOString();
  const characterClass = resolveCharacterClass(input.characterClass);
  const maxHp = maxHpForCharacter(characterClass, STARTING_LEVEL, input.stats);
  const character: Character = {
    id: createId("hero"),
    playerId: input.playerId.trim(),
    playerName: input.playerName.trim(),
    characterName: input.characterName.trim(),
    characterClass,
    level: STARTING_LEVEL,
    experience: 0,
    stats: input.stats,
    maxHp,
    currentHp: maxHp,
    inventory: [],
    gold: 0,
    equipment: {},
    equipmentBag: [],
    isDead: false,
    campaignId: input.campaignId?.trim() || null,
    createdAt: now,
    updatedAt: now,
  };

  const characters = await listCharacters(undefined, dataDir);
  characters.push(character);
  await writeJsonFile(FILE_NAME, characters, dataDir);
  return character;
}

export async function awardExperience(
  id: string,
  amount: number,
  playerId?: string,
  dataDir?: string,
): Promise<Character | null> {
  const characters = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  const index = characters.findIndex((entry) => {
    const character = normalizeCharacter(entry);
    return character.id === id && matchesPlayer(character, playerId);
  });

  if (index === -1 || amount <= 0) {
    return index === -1 ? null : normalizeCharacter(characters[index]);
  }

  const character = normalizeCharacter(characters[index]);
  const updated: Character = {
    ...character,
    experience: character.experience + Math.floor(amount),
    updatedAt: new Date().toISOString(),
  };

  characters[index] = updated;
  await writeJsonFile(FILE_NAME, characters, dataDir);
  return updated;
}

export async function updateCharacter(
  id: string,
  patch: Partial<
    Pick<
      Character,
      | "currentHp"
      | "maxHp"
      | "inventory"
      | "gold"
      | "equipment"
      | "equipmentBag"
      | "isDead"
      | "level"
      | "experience"
      | "stats"
    >
  >,
  playerId?: string,
  dataDir?: string,
): Promise<Character | null> {
  const characters = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  const index = characters.findIndex((entry) => {
    const character = normalizeCharacter(entry);
    return character.id === id && matchesPlayer(character, playerId);
  });

  if (index === -1) {
    return null;
  }

  const character = normalizeCharacter(characters[index]);
  const updated: Character = {
    ...character,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  if (typeof patch.currentHp === "number") {
    updated.currentHp = Math.max(
      0,
      Math.min(Math.floor(patch.currentHp), updated.maxHp),
    );
    updated.isDead = updated.currentHp <= 0;
  }

  characters[index] = updated;
  await writeJsonFile(FILE_NAME, characters, dataDir);
  return updated;
}

export async function restoreCharacterSnapshot(
  id: string,
  snapshot: Pick<
    Character,
    | "level"
    | "experience"
    | "stats"
    | "currentHp"
    | "maxHp"
    | "inventory"
    | "gold"
    | "equipment"
    | "equipmentBag"
    | "isDead"
  >,
  playerId?: string,
  dataDir?: string,
): Promise<Character | null> {
  return updateCharacter(
    id,
    {
      level: snapshot.level,
      experience: snapshot.experience,
      stats: snapshot.stats,
      currentHp: snapshot.currentHp,
      maxHp: snapshot.maxHp,
      inventory: snapshot.inventory,
      gold: snapshot.gold,
      equipment: snapshot.equipment,
      equipmentBag: snapshot.equipmentBag,
      isDead: snapshot.isDead,
    },
    playerId,
    dataDir,
  );
}

export async function levelUpCharacter(
  id: string,
  statKey: keyof StatBlock,
  options?: { dataDir?: string; skipXpCheck?: boolean; playerId?: string },
): Promise<Character | null> {
  const dataDir = options?.dataDir;
  const playerId = options?.playerId;
  const characters = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  const index = characters.findIndex((entry) => {
    const character = normalizeCharacter(entry);
    return character.id === id && matchesPlayer(character, playerId);
  });

  if (index === -1) {
    return null;
  }

  const character = normalizeCharacter(characters[index]);

  if (!options?.skipXpCheck && !isReadyToLevelUp(character)) {
    return null;
  }

  const gain = levelUpStatGain(statKey, character.characterClass);

  if (!canApplyLevelUpStat(character.stats, statKey, gain)) {
    return null;
  }

  const threshold = xpToNextLevel(character.level);
  const nextStats = applyLevelUpStat(character.stats, statKey, gain);
  const nextLevel = character.level + 1;
  const nextMaxHp = maxHpForCharacter(
    character.characterClass,
    nextLevel,
    nextStats,
  );

  const updated: Character = {
    ...character,
    level: nextLevel,
    experience: Math.max(0, character.experience - threshold),
    stats: nextStats,
    maxHp: nextMaxHp,
    currentHp: nextMaxHp,
    isDead: false,
    updatedAt: new Date().toISOString(),
  };

  characters[index] = updated;
  await writeJsonFile(FILE_NAME, characters, dataDir);
  return updated;
}

export async function equipCharacterItem(
  id: string,
  itemId: string,
  playerId?: string,
  dataDir?: string,
): Promise<{ character: Character | null; error?: string }> {
  const character = await getCharacter(id, playerId, dataDir);
  if (!character) {
    return { character: null, error: "Character not found." };
  }

  const result = equipItem(character, itemId);
  if (result.error) {
    return { character, error: result.error };
  }

  const updated = await updateCharacter(id, {
    equipment: result.character.equipment,
    equipmentBag: result.character.equipmentBag,
  }, playerId, dataDir);

  return { character: updated, error: updated ? undefined : "Character not found." };
}

export async function unequipCharacterItem(
  id: string,
  slot: EquipmentSlot,
  playerId?: string,
  dataDir?: string,
): Promise<{ character: Character | null; error?: string }> {
  const character = await getCharacter(id, playerId, dataDir);
  if (!character) {
    return { character: null, error: "Character not found." };
  }

  const result = unequipItem(character, slot);
  if (result.error) {
    return { character, error: result.error };
  }

  const updated = await updateCharacter(id, {
    equipment: result.character.equipment,
    equipmentBag: result.character.equipmentBag,
  }, playerId, dataDir);

  return { character: updated, error: updated ? undefined : "Character not found." };
}

export async function buyCharacterShopItem(
  id: string,
  catalogItem: EquipmentItem,
  playerId?: string,
  dataDir?: string,
): Promise<{ character: Character | null; error?: string }> {
  const character = await getCharacter(id, playerId, dataDir);
  if (!character) {
    return { character: null, error: "Character not found." };
  }

  const result = buyShopItem(character, catalogItem);
  if (result.error) {
    return { character, error: result.error };
  }

  const updated = await updateCharacter(id, {
    gold: result.character.gold,
    equipmentBag: result.character.equipmentBag,
  }, playerId, dataDir);

  return { character: updated, error: updated ? undefined : "Character not found." };
}

export async function sellCharacterBagItem(
  id: string,
  itemId: string,
  playerId?: string,
  dataDir?: string,
): Promise<{ character: Character | null; goldEarned?: number; error?: string }> {
  const character = await getCharacter(id, playerId, dataDir);
  if (!character) {
    return { character: null, error: "Character not found." };
  }

  const result = sellBagItem(character, itemId);
  if (result.error) {
    return { character, error: result.error };
  }

  const updated = await updateCharacter(id, {
    gold: result.character.gold,
    equipmentBag: result.character.equipmentBag,
  }, playerId, dataDir);

  return {
    character: updated,
    goldEarned: result.goldEarned,
    error: updated ? undefined : "Character not found.",
  };
}

export async function enhanceCharacterEquipment(
  id: string,
  slot: EquipmentSlot,
  playerId?: string,
  dataDir?: string,
): Promise<{ character: Character | null; cost?: number; error?: string }> {
  const character = await getCharacter(id, playerId, dataDir);
  if (!character) {
    return { character: null, error: "Character not found." };
  }

  const result = payForEnhancement(character, slot);
  if (result.error) {
    return { character, cost: result.cost, error: result.error };
  }

  const updated = await updateCharacter(id, {
    gold: result.character.gold,
    equipment: result.character.equipment,
  }, playerId, dataDir);

  return {
    character: updated,
    cost: result.cost,
    error: updated ? undefined : "Character not found.",
  };
}

export async function deleteCharacter(
  id: string,
  playerId?: string,
  dataDir?: string,
): Promise<boolean> {
  const characters = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  const nextCharacters = characters.filter((entry) => {
    const character = normalizeCharacter(entry);
    if (character.id !== id) {
      return true;
    }
    if (playerId && character.playerId !== playerId) {
      return true;
    }
    return false;
  });

  if (nextCharacters.length === characters.length) {
    return false;
  }

  await writeJsonFile(FILE_NAME, nextCharacters, dataDir);
  return true;
}