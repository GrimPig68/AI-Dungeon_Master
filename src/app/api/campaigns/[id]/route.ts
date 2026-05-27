import { jsonError, jsonOk } from "@/lib/api-helpers";
import {
  parsePlayerIdFromBody,
  parsePlayerIdFromSearchParams,
  requirePlayerId,
} from "@/lib/player-api";
import {
  deleteCampaign,
  getCampaign,
  restoreCampaignCheckpoint,
  saveCampaignCheckpoint,
  updateCampaign,
} from "@/lib/campaigns-store";
import type { AdventureMessage } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type CampaignPatchBody = {
  playerId?: unknown;
  name?: unknown;
  messages?: unknown;
  characterIds?: unknown;
  sceneSummary?: unknown;
  status?: unknown;
  activeMonsters?: unknown;
  completionSummary?: unknown;
  completedMilestones?: unknown;
  turnCount?: unknown;
  objectiveProgress?: unknown;
  saveCheckpoint?: unknown;
  restoreCheckpoint?: unknown;
  checkpointId?: unknown;
};

function isAdventureMessage(value: unknown): value is AdventureMessage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const message = value as AdventureMessage;
  return (
    (message.speaker === "player" || message.speaker === "dm") &&
    typeof message.text === "string"
  );
}

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const playerId = parsePlayerIdFromSearchParams(searchParams);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const campaign = await getCampaign(id, playerId!);

  if (!campaign) {
    return jsonError("Campaign not found.", 404);
  }

  return jsonOk({ campaign });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  let body: CampaignPatchBody;

  try {
    body = (await request.json()) as CampaignPatchBody;
  } catch {
    return jsonError("Please send campaign updates as JSON.", 400);
  }

  const playerId = parsePlayerIdFromBody(body);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  if (body.saveCheckpoint === true) {
    const { listCharactersForCampaign } = await import("@/lib/characters-store");
    const characters = await listCharactersForCampaign(id, playerId!);
    const campaign = await saveCampaignCheckpoint(id, characters, playerId!);
    if (!campaign) {
      return jsonError("Campaign not found.", 404);
    }
    return jsonOk({ campaign });
  }

  if (body.restoreCheckpoint === true) {
    const checkpointId =
      typeof body.checkpointId === "string" ? body.checkpointId : undefined;
    const campaign = await restoreCampaignCheckpoint(id, checkpointId, playerId!);
    if (!campaign) {
      return jsonError("No checkpoint available to restore.", 404);
    }
    return jsonOk({ campaign });
  }

  const patch: Parameters<typeof updateCampaign>[1] = {};

  if (typeof body.name === "string") {
    patch.name = body.name;
  }

  if (typeof body.sceneSummary === "string") {
    patch.sceneSummary = body.sceneSummary;
  }

  if (typeof body.completionSummary === "string") {
    patch.completionSummary = body.completionSummary;
  }

  if (Array.isArray(body.completedMilestones)) {
    patch.completedMilestones = body.completedMilestones.filter(
      (milestoneId): milestoneId is string => typeof milestoneId === "string",
    );
  }

  if (typeof body.turnCount === "number" && Number.isFinite(body.turnCount)) {
    patch.turnCount = Math.max(0, Math.floor(body.turnCount));
  }

  if (typeof body.objectiveProgress === "number" && Number.isFinite(body.objectiveProgress)) {
    patch.objectiveProgress = Math.max(0, Math.min(100, Math.floor(body.objectiveProgress)));
  }

  if (body.status === "active" || body.status === "completed" || body.status === "failed") {
    patch.status = body.status;
  }

  if (Array.isArray(body.messages)) {
    if (!body.messages.every(isAdventureMessage)) {
      return jsonError("Campaign messages must include speaker and text.", 400);
    }
    patch.messages = body.messages;
  }

  if (Array.isArray(body.characterIds)) {
    patch.characterIds = body.characterIds.filter(
      (characterId): characterId is string => typeof characterId === "string",
    );
  }

  if (Array.isArray(body.activeMonsters)) {
    patch.activeMonsters = body.activeMonsters as Parameters<
      typeof updateCampaign
    >[1]["activeMonsters"];
  }

  const campaign = await updateCampaign(id, patch, playerId!);

  if (!campaign) {
    return jsonError("Campaign not found.", 404);
  }

  return jsonOk({ campaign });
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const playerId = parsePlayerIdFromSearchParams(searchParams);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const deleted = await deleteCampaign(id, playerId!);

  if (!deleted) {
    return jsonError("Campaign not found.", 404);
  }

  return jsonOk({ ok: true });
}
