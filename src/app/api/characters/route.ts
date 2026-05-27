import { jsonError, jsonOk } from "@/lib/api-helpers";
import { isCharacterClassId } from "@/lib/classes";
import { getCampaign, linkCharacterToCampaign } from "@/lib/campaigns-store";
import { listCharacters, saveCharacter } from "@/lib/characters-store";
import {
  parsePlayerIdFromBody,
  parsePlayerIdFromSearchParams,
  requirePlayerId,
} from "@/lib/player-api";
import type { StatBlock } from "@/lib/types";

type CharacterBody = {
  playerId?: unknown;
  playerName?: unknown;
  characterName?: unknown;
  characterClass?: unknown;
  role?: unknown;
  stats?: unknown;
  campaignId?: unknown;
};

function isStatBlock(value: unknown): value is StatBlock {
  if (!value || typeof value !== "object") {
    return false;
  }

  const stats = value as Record<string, unknown>;
  const keys: (keyof StatBlock)[] = [
    "might",
    "agility",
    "grit",
    "wits",
    "insight",
    "spirit",
  ];

  return keys.every((key) => {
    const stat = stats[key];
    return typeof stat === "number" && Number.isFinite(stat) && stat >= 3 && stat <= 18;
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const playerId = parsePlayerIdFromSearchParams(searchParams);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const campaignId = searchParams.get("campaignId")?.trim();

  const characters = await listCharacters(playerId!);

  if (!campaignId) {
    return jsonOk({ characters });
  }

  const campaign = await getCampaign(campaignId, playerId!);
  const linkedIds = new Set(campaign?.characterIds ?? []);
  const filtered = characters.filter(
    (character) =>
      character.campaignId === campaignId || linkedIds.has(character.id),
  );

  return jsonOk({ characters: filtered });
}

export async function POST(request: Request) {
  let body: CharacterBody;

  try {
    body = (await request.json()) as CharacterBody;
  } catch {
    return jsonError("Please send character details as JSON.", 400);
  }

  const playerId = parsePlayerIdFromBody(body);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const playerName = typeof body.playerName === "string" ? body.playerName.trim() : "";
  const characterName =
    typeof body.characterName === "string" ? body.characterName.trim() : "";
  const characterClassRaw =
    typeof body.characterClass === "string"
      ? body.characterClass.trim()
      : typeof body.role === "string"
        ? body.role.trim()
        : "";
  const campaignId =
    typeof body.campaignId === "string" ? body.campaignId.trim() : null;

  if (!playerName || !characterName) {
    return jsonError("Player name and character name are required.", 400);
  }

  if (!characterClassRaw || !isCharacterClassId(characterClassRaw)) {
    return jsonError("Please choose a valid adventurer class.", 400);
  }

  if (!isStatBlock(body.stats)) {
    return jsonError("Please roll or provide valid stats before saving.", 400);
  }

  const character = await saveCharacter({
    playerId: playerId!,
    playerName,
    characterName,
    characterClass: characterClassRaw,
    stats: body.stats,
    campaignId,
  });

  if (campaignId) {
    await linkCharacterToCampaign(campaignId, character.id, playerId!);
  }

  return jsonOk({ character }, 201);
}
