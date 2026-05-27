import { buildDmPrompt, parseDmResponse } from "@/lib/dm-payload";
import { resolveStoryFromRequestContext } from "@/lib/campaign-story";
import { OLLAMA_UNAVAILABLE_MESSAGE, ollamaGenerate } from "@/lib/ollama";
import type { CampaignMilestone, ScenarioLength } from "@/lib/types";

type DmRequestBody = {
  action?: unknown;
  context?: {
    heroName?: unknown;
    heroClass?: unknown;
    level?: unknown;
    currentHp?: unknown;
    maxHp?: unknown;
    gold?: unknown;
    inventory?: unknown;
    equipment?: unknown;
    effectiveStats?: unknown;
    activeMonsters?: unknown;
    sceneSummary?: unknown;
    randomEncounter?: unknown;
    scenarioName?: unknown;
    storyTitle?: unknown;
    setting?: unknown;
    objective?: unknown;
    milestones?: unknown;
    minTurnsBeforeCompletion?: unknown;
    suggestedLength?: unknown;
    generatedAt?: unknown;
    turnCount?: unknown;
    completedMilestones?: unknown;
    objectiveProgress?: unknown;
    recentMessages?: unknown;
  };
};

function stripMarkdownEmphasis(text: string) {
  return text
    .replace(/\*\*([^\s*](?:[^*]*?[^\s*])?)\*\*/g, "$1")
    .replace(/\*([^\s*](?:[^*]*?[^\s*])?)\*/g, "$1");
}

function jsonError(error: string, status: number) {
  return Response.json({ error }, { status });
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

export async function POST(request: Request) {
  let body: DmRequestBody;

  try {
    body = (await request.json()) as DmRequestBody;
  } catch {
    return jsonError("Please send a player action as JSON.", 400);
  }

  const action = typeof body.action === "string" ? body.action.trim() : "";

  if (!action) {
    return jsonError("Please type an action for your adventurer first.", 400);
  }

  const context = body.context;
  const scenarioName =
    typeof context?.scenarioName === "string" ? context.scenarioName : undefined;
  const story = resolveStoryFromRequestContext({
    scenarioName,
    storyTitle:
      typeof context?.storyTitle === "string" ? context.storyTitle : undefined,
    setting: typeof context?.setting === "string" ? context.setting : undefined,
    objective: typeof context?.objective === "string" ? context.objective : undefined,
    milestones: normalizeMilestones(context?.milestones),
    generatedAt:
      typeof context?.generatedAt === "string" ? context.generatedAt : undefined,
    minTurnsBeforeCompletion:
      typeof context?.minTurnsBeforeCompletion === "number"
        ? context.minTurnsBeforeCompletion
        : undefined,
    suggestedLength: normalizeSuggestedLength(context?.suggestedLength),
  });
  const prompt = buildDmPrompt(action, {
    heroName: typeof context?.heroName === "string" ? context.heroName : undefined,
    heroClass: typeof context?.heroClass === "string" ? context.heroClass : undefined,
    level: typeof context?.level === "number" ? context.level : undefined,
    currentHp: typeof context?.currentHp === "number" ? context.currentHp : undefined,
    maxHp: typeof context?.maxHp === "number" ? context.maxHp : undefined,
    gold: typeof context?.gold === "number" ? context.gold : undefined,
    inventory: Array.isArray(context?.inventory)
      ? context.inventory.filter((item): item is string => typeof item === "string")
      : undefined,
    equipment: Array.isArray(context?.equipment)
      ? context.equipment.filter((item): item is string => typeof item === "string")
      : undefined,
    effectiveStats:
      typeof context?.effectiveStats === "string" ? context.effectiveStats : undefined,
    activeMonsters: Array.isArray(context?.activeMonsters)
      ? context.activeMonsters.filter((item): item is string => typeof item === "string")
      : undefined,
    sceneSummary:
      typeof context?.sceneSummary === "string" ? context.sceneSummary : undefined,
    randomEncounter:
      typeof context?.randomEncounter === "string" ? context.randomEncounter : undefined,
    story: story ?? undefined,
    turnCount: typeof context?.turnCount === "number" ? context.turnCount : undefined,
    completedMilestones: Array.isArray(context?.completedMilestones)
      ? context.completedMilestones.filter((item): item is string => typeof item === "string")
      : undefined,
    objectiveProgress:
      typeof context?.objectiveProgress === "number" ? context.objectiveProgress : undefined,
    recentMessages: Array.isArray(context?.recentMessages)
      ? context.recentMessages.filter((item): item is string => typeof item === "string")
      : undefined,
  });

  try {
    const data = await ollamaGenerate(prompt);
    const rawResponse =
      typeof data.response === "string" && data.response.trim()
        ? stripMarkdownEmphasis(data.response.trim())
        : "";

    const parsed = parseDmResponse(rawResponse);

    return Response.json({
      response: parsed.narration,
      gameEffects: parsed.payload,
      parseFailed: parsed.parseFailed,
    });
  } catch {
    return jsonError(OLLAMA_UNAVAILABLE_MESSAGE, 503);
  }
}
