import { createId } from "./id";
import { getDataDir, readJsonFile, writeJsonFile } from "./storage";
import type { Campaign, Character, Player } from "./types";

const FILE_NAME = "players.json";
export const DEFAULT_PLAYER_NAME = "Family";

function normalizePlayer(raw: unknown): Player | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name.trim() : "";
  if (!name) {
    return null;
  }

  return {
    id: typeof record.id === "string" ? record.id : createId("player"),
    name,
    createdAt: String(record.createdAt ?? new Date().toISOString()),
  };
}

export async function listPlayers(dataDir?: string): Promise<Player[]> {
  await ensurePlayerMigration(dataDir);
  const players = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  return players
    .map(normalizePlayer)
    .filter((player): player is Player => player !== null)
    .sort(
      (left, right) =>
        new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
    );
}

export async function getPlayer(
  id: string,
  dataDir?: string,
): Promise<Player | null> {
  const players = await listPlayers(dataDir);
  return players.find((player) => player.id === id) ?? null;
}

export async function createPlayer(
  name: string,
  dataDir?: string,
): Promise<Player> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("Player name is required.");
  }

  const now = new Date().toISOString();
  const player: Player = {
    id: createId("player"),
    name: trimmedName,
    createdAt: now,
  };

  const players = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  players.push(player);
  await writeJsonFile(FILE_NAME, players, dataDir);
  return player;
}

async function getOrCreateDefaultPlayer(dataDir?: string): Promise<Player> {
  const players = await readJsonFile<unknown[]>(FILE_NAME, [], dataDir);
  const normalized = players
    .map(normalizePlayer)
    .filter((player): player is Player => player !== null);

  const existingDefault = normalized.find(
    (player) => player.name.toLowerCase() === DEFAULT_PLAYER_NAME.toLowerCase(),
  );
  if (existingDefault) {
    return existingDefault;
  }

  const player: Player = {
    id: createId("player"),
    name: DEFAULT_PLAYER_NAME,
    createdAt: new Date().toISOString(),
  };
  players.push(player);
  await writeJsonFile(FILE_NAME, players, dataDir);
  return player;
}

const migrationPromises = new Map<string, Promise<void>>();

export async function ensurePlayerMigration(dataDir?: string): Promise<void> {
  const resolvedDataDir = dataDir ?? getDataDir();
  const existingPromise = migrationPromises.get(resolvedDataDir);
  if (existingPromise) {
    await existingPromise;
    return;
  }

  const migrationPromise = runPlayerMigration(resolvedDataDir);
  migrationPromises.set(resolvedDataDir, migrationPromise);
  try {
    await migrationPromise;
  } finally {
    migrationPromises.delete(resolvedDataDir);
  }
}

async function runPlayerMigration(dataDir?: string): Promise<void> {
  const campaigns = await readJsonFile<Campaign[]>("campaigns.json", [], dataDir);
  const characters = await readJsonFile<Character[]>("characters.json", [], dataDir);

  const hasOrphanCampaigns = campaigns.some(
    (campaign) => !(campaign as Campaign & { playerId?: string }).playerId,
  );
  const hasOrphanCharacters = characters.some(
    (character) => !(character as Character & { playerId?: string }).playerId,
  );

  if (!hasOrphanCampaigns && !hasOrphanCharacters) {
    return;
  }

  const defaultPlayer = await getOrCreateDefaultPlayer(dataDir);
  let campaignsChanged = false;
  const campaignPlayerById = new Map<string, string>();

  for (const campaign of campaigns) {
    const record = campaign as Campaign & { playerId?: string };
    if (typeof record.playerId === "string" && record.playerId.trim()) {
      campaignPlayerById.set(record.id, record.playerId);
      continue;
    }

    record.playerId = defaultPlayer.id;
    campaignPlayerById.set(record.id, defaultPlayer.id);
    campaignsChanged = true;
  }

  if (campaignsChanged) {
    await writeJsonFile("campaigns.json", campaigns, dataDir);
  }

  let charactersChanged = false;

  for (const character of characters) {
    const record = character as Character & { playerId?: string };
    if (typeof record.playerId === "string" && record.playerId.trim()) {
      continue;
    }

    record.playerId =
      (character.campaignId
        ? campaignPlayerById.get(character.campaignId)
        : undefined) ?? defaultPlayer.id;
    charactersChanged = true;
  }

  if (charactersChanged) {
    await writeJsonFile("characters.json", characters, dataDir);
  }
}
