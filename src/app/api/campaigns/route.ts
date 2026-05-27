import { jsonError, jsonOk } from "@/lib/api-helpers";
import {
  parsePlayerIdFromBody,
  parsePlayerIdFromSearchParams,
  requirePlayerId,
} from "@/lib/player-api";
import { createCampaign, listCampaigns } from "@/lib/campaigns-store";
import { isAdventureGenre } from "@/lib/story-generation";
import type { AdventureMessage, CampaignMilestone, ScenarioLength } from "@/lib/types";

type CampaignBody = {
  playerId?: unknown;
  name?: unknown;
  scenarioName?: unknown;
  scenarioStarter?: unknown;
  messages?: unknown;
  characterIds?: unknown;
  sceneSummary?: unknown;
  genre?: unknown;
  storyTitle?: unknown;
  storyHook?: unknown;
  setting?: unknown;
  objective?: unknown;
  milestones?: unknown;
  generatedAt?: unknown;
  playerPrompt?: unknown;
  minTurnsBeforeCompletion?: unknown;
  suggestedLength?: unknown;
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

function normalizeMilestones(value: unknown): CampaignMilestone[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const milestones: CampaignMilestone[] = [];

  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }

    const record = entry as Record<string, unknown>;
    const id = typeof record.id === "string" ? record.id.trim() : "";
    const label = typeof record.label === "string" ? record.label.trim() : "";
    if (!id || !label) {
      continue;
    }

    milestones.push({ id, label });
  }

  return milestones;
}

function normalizeSuggestedLength(value: unknown): ScenarioLength | undefined {
  if (value === "short" || value === "medium" || value === "long") {
    return value;
  }
  return undefined;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const playerId = parsePlayerIdFromSearchParams(searchParams);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const campaigns = await listCampaigns(playerId!);
  return jsonOk({ campaigns });
}

export async function POST(request: Request) {
  let body: CampaignBody;

  try {
    body = (await request.json()) as CampaignBody;
  } catch {
    return jsonError("Please send campaign details as JSON.", 400);
  }

  const playerId = parsePlayerIdFromBody(body);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const scenarioName =
    typeof body.scenarioName === "string" ? body.scenarioName.trim() : "";
  const scenarioStarter =
    typeof body.scenarioStarter === "string" ? body.scenarioStarter.trim() : "";

  if (!name || !scenarioName || !scenarioStarter) {
    return jsonError("Campaign name and scenario details are required.", 400);
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!messages.every(isAdventureMessage)) {
    return jsonError("Campaign messages must include speaker and text.", 400);
  }

  const characterIds = Array.isArray(body.characterIds)
    ? body.characterIds.filter((id): id is string => typeof id === "string")
    : [];

  const generatedAt =
    typeof body.generatedAt === "string" && body.generatedAt.trim()
      ? body.generatedAt.trim()
      : body.generatedAt === null
        ? null
        : undefined;

  const campaign = await createCampaign({
    playerId: playerId!,
    name,
    scenarioName,
    scenarioStarter,
    messages,
    characterIds,
    sceneSummary:
      typeof body.sceneSummary === "string" ? body.sceneSummary : undefined,
    genre: isAdventureGenre(body.genre) ? body.genre : null,
    storyTitle:
      typeof body.storyTitle === "string" ? body.storyTitle.trim() : undefined,
    storyHook:
      typeof body.storyHook === "string" ? body.storyHook.trim() : undefined,
    setting: typeof body.setting === "string" ? body.setting.trim() : undefined,
    objective:
      typeof body.objective === "string" ? body.objective.trim() : undefined,
    milestones: normalizeMilestones(body.milestones),
    generatedAt,
    playerPrompt:
      typeof body.playerPrompt === "string" ? body.playerPrompt.trim() : undefined,
    minTurnsBeforeCompletion:
      typeof body.minTurnsBeforeCompletion === "number"
        ? body.minTurnsBeforeCompletion
        : undefined,
    suggestedLength: normalizeSuggestedLength(body.suggestedLength),
  });

  return jsonOk({ campaign }, 201);
}
