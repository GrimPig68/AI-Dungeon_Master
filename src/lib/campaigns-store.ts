import {
  appendCheckpoint,
  createCheckpoint,
  normalizeCampaignStatus,
} from "./checkpoints";
import { createId } from "./id";
import { isAdventureGenre } from "./story-generation";
import { ensurePlayerMigration } from "./players-store";
import { readJsonFile, writeJsonFile } from "./storage";
import type {
  AdventureGenre,
  AdventureMessage,
  Campaign,
  CampaignCheckpoint,
  CampaignMilestone,
  CampaignMonster,
  CampaignStatus,
  Character,
  ScenarioLength,
} from "./types";

const FILE_NAME = "campaigns.json";

function normalizeMonsters(value: unknown): CampaignMonster[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const name = typeof record.name === "string" ? record.name.trim() : "";
      if (!name) {
        return null;
      }

      const threatRaw = record.threat;
      const threat =
        threatRaw === "minion" ||
        threatRaw === "standard" ||
        threatRaw === "elite" ||
        threatRaw === "boss"
          ? threatRaw
          : "standard";

      return {
        id: typeof record.id === "string" ? record.id : createId("foe"),
        name,
        threat,
        level:
          typeof record.level === "number" && Number.isFinite(record.level)
            ? Math.max(1, Math.floor(record.level))
            : 1,
        defeated: record.defeated === true,
      } satisfies CampaignMonster;
    })
    .filter((monster): monster is CampaignMonster => monster !== null);
}

function normalizeCheckpoints(value: unknown): CampaignCheckpoint[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const messages = Array.isArray(record.messages) ? record.messages : [];
      const snapshots =
        record.characterSnapshots && typeof record.characterSnapshots === "object"
          ? (record.characterSnapshots as CampaignCheckpoint["characterSnapshots"])
          : {};

      return {
        id: typeof record.id === "string" ? record.id : createId("save"),
        createdAt: String(record.createdAt ?? ""),
        messages: messages as AdventureMessage[],
        sceneSummary: String(record.sceneSummary ?? ""),
        status: normalizeCampaignStatus(record.status),
        characterSnapshots: snapshots,
      } satisfies CampaignCheckpoint;
    })
    .filter((checkpoint): checkpoint is CampaignCheckpoint => checkpoint !== null);
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter(Boolean);
}

function normalizeObjectiveProgress(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.floor(value)));
}

function normalizeTurnCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
}

function normalizeMilestones(value: unknown): CampaignMilestone[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const id = typeof record.id === "string" ? record.id.trim() : "";
      const label = typeof record.label === "string" ? record.label.trim() : "";
      if (!id || !label) {
        return null;
      }

      return { id, label } satisfies CampaignMilestone;
    })
    .filter((milestone): milestone is CampaignMilestone => milestone !== null);
}

function normalizeSuggestedLength(value: unknown): ScenarioLength | undefined {
  if (value === "short" || value === "medium" || value === "long") {
    return value;
  }
  return undefined;
}

function normalizeCampaign(raw: Campaign): Campaign {
  const generatedAt =
    typeof raw.generatedAt === "string" && raw.generatedAt.trim()
      ? raw.generatedAt.trim()
      : raw.generatedAt === null
        ? null
        : undefined;

  return {
    ...raw,
    playerId: String(raw.playerId ?? ""),
    status: normalizeCampaignStatus(raw.status),
    checkpoints: normalizeCheckpoints(raw.checkpoints),
    activeMonsters: normalizeMonsters(raw.activeMonsters),
    completionSummary: String(raw.completionSummary ?? ""),
    completedMilestones: normalizeStringArray(raw.completedMilestones),
    turnCount: normalizeTurnCount(raw.turnCount),
    objectiveProgress: normalizeObjectiveProgress(raw.objectiveProgress),
    genre: isAdventureGenre(raw.genre) ? raw.genre : raw.genre ?? null,
    storyTitle:
      typeof raw.storyTitle === "string" ? raw.storyTitle.trim() || undefined : undefined,
    storyHook:
      typeof raw.storyHook === "string" ? raw.storyHook.trim() || undefined : undefined,
    setting:
      typeof raw.setting === "string" ? raw.setting.trim() || undefined : undefined,
    objective:
      typeof raw.objective === "string" ? raw.objective.trim() || undefined : undefined,
    milestones: normalizeMilestones(raw.milestones),
    generatedAt,
    playerPrompt:
      typeof raw.playerPrompt === "string"
        ? raw.playerPrompt.trim() || undefined
        : undefined,
    minTurnsBeforeCompletion:
      typeof raw.minTurnsBeforeCompletion === "number" &&
      Number.isFinite(raw.minTurnsBeforeCompletion)
        ? Math.max(4, Math.min(20, Math.floor(raw.minTurnsBeforeCompletion)))
        : undefined,
    suggestedLength: normalizeSuggestedLength(raw.suggestedLength),
  };
}

function matchesPlayer(campaign: Campaign, playerId?: string): boolean {
  return !playerId || campaign.playerId === playerId;
}

export async function listCampaigns(
  playerId?: string,
  dataDir?: string,
): Promise<Campaign[]> {
  await ensurePlayerMigration(dataDir);
  const campaigns = await readJsonFile<Campaign[]>(FILE_NAME, [], dataDir);
  return campaigns
    .map(normalizeCampaign)
    .filter((campaign) => matchesPlayer(campaign, playerId))
    .sort(
      (left, right) =>
        new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
    );
}

export async function getCampaign(
  id: string,
  playerId?: string,
  dataDir?: string,
): Promise<Campaign | null> {
  const campaigns = await listCampaigns(undefined, dataDir);
  const campaign = campaigns.find((entry) => entry.id === id) ?? null;
  if (!campaign || !matchesPlayer(campaign, playerId)) {
    return null;
  }
  return campaign;
}

export async function createCampaign(
  input: {
    playerId: string;
    name: string;
    scenarioName: string;
    scenarioStarter: string;
    messages: AdventureMessage[];
    characterIds?: string[];
    sceneSummary?: string;
    genre?: AdventureGenre | null;
    storyTitle?: string;
    storyHook?: string;
    setting?: string;
    objective?: string;
    milestones?: CampaignMilestone[];
    generatedAt?: string | null;
    playerPrompt?: string;
    minTurnsBeforeCompletion?: number;
    suggestedLength?: ScenarioLength;
  },
  dataDir?: string,
): Promise<Campaign> {
  const now = new Date().toISOString();
  const campaign: Campaign = {
    id: createId("camp"),
    playerId: input.playerId.trim(),
    name: input.name.trim(),
    scenarioName: input.scenarioName.trim(),
    scenarioStarter: input.scenarioStarter.trim(),
    characterIds: input.characterIds ?? [],
    messages: input.messages,
    sceneSummary: input.sceneSummary?.trim() ?? "",
    status: "active",
    checkpoints: [],
    activeMonsters: [],
    completionSummary: "",
    completedMilestones: [],
    turnCount: 0,
    objectiveProgress: 0,
    genre: input.genre ?? null,
    storyTitle: input.storyTitle?.trim() || undefined,
    storyHook: input.storyHook?.trim() || undefined,
    setting: input.setting?.trim() || undefined,
    objective: input.objective?.trim() || undefined,
    milestones: input.milestones ?? [],
    generatedAt: input.generatedAt ?? undefined,
    playerPrompt: input.playerPrompt?.trim() || undefined,
    minTurnsBeforeCompletion: input.minTurnsBeforeCompletion,
    suggestedLength: input.suggestedLength,
    createdAt: now,
    updatedAt: now,
  };

  const campaigns = await readJsonFile<Campaign[]>(FILE_NAME, [], dataDir);
  campaigns.push(campaign);
  await writeJsonFile(FILE_NAME, campaigns, dataDir);
  return campaign;
}

export async function updateCampaign(
  id: string,
  patch: Partial<
    Pick<
      Campaign,
      | "name"
      | "messages"
      | "characterIds"
      | "sceneSummary"
      | "scenarioName"
      | "scenarioStarter"
      | "status"
      | "checkpoints"
      | "activeMonsters"
      | "completionSummary"
      | "completedMilestones"
      | "turnCount"
      | "objectiveProgress"
      | "genre"
      | "storyTitle"
      | "storyHook"
      | "setting"
      | "objective"
      | "milestones"
      | "generatedAt"
      | "playerPrompt"
      | "minTurnsBeforeCompletion"
      | "suggestedLength"
    >
  >,
  playerId?: string,
  dataDir?: string,
): Promise<Campaign | null> {
  const campaigns = await readJsonFile<Campaign[]>(FILE_NAME, [], dataDir);
  const index = campaigns.findIndex((campaign) => campaign.id === id);

  if (index === -1) {
    return null;
  }

  const current = normalizeCampaign(campaigns[index]!);
  if (playerId && current.playerId !== playerId) {
    return null;
  }
  const updated: Campaign = normalizeCampaign({
    ...current,
    ...patch,
    name: patch.name?.trim() ?? current.name,
    sceneSummary: patch.sceneSummary?.trim() ?? current.sceneSummary,
    completionSummary: patch.completionSummary?.trim() ?? current.completionSummary,
    updatedAt: new Date().toISOString(),
  });

  campaigns[index] = updated;
  await writeJsonFile(FILE_NAME, campaigns, dataDir);
  return updated;
}

export async function saveCampaignCheckpoint(
  id: string,
  characters: Character[],
  playerId?: string,
  dataDir?: string,
): Promise<Campaign | null> {
  const campaign = await getCampaign(id, playerId, dataDir);
  if (!campaign) {
    return null;
  }

  const checkpoint = createCheckpoint(campaign, characters);
  return updateCampaign(
    id,
    {
      checkpoints: appendCheckpoint(campaign.checkpoints, checkpoint),
    },
    playerId,
    dataDir,
  );
}

export async function restoreCampaignCheckpoint(
  id: string,
  checkpointId?: string,
  playerId?: string,
  dataDir?: string,
): Promise<Campaign | null> {
  const campaign = await getCampaign(id, playerId, dataDir);
  if (!campaign || campaign.checkpoints.length === 0) {
    return null;
  }

  const checkpoint =
    checkpointId != null
      ? campaign.checkpoints.find((entry) => entry.id === checkpointId)
      : campaign.checkpoints[campaign.checkpoints.length - 1];

  if (!checkpoint) {
    return null;
  }

  return updateCampaign(
    id,
    {
      messages: checkpoint.messages,
      sceneSummary: checkpoint.sceneSummary,
      status: checkpoint.status,
    },
    playerId,
    dataDir,
  );
}

export async function setCampaignStatus(
  id: string,
  status: CampaignStatus,
  completionSummary?: string,
  playerId?: string,
  dataDir?: string,
): Promise<Campaign | null> {
  return updateCampaign(
    id,
    {
      status,
      completionSummary,
    },
    playerId,
    dataDir,
  );
}

export async function linkCharacterToCampaign(
  campaignId: string,
  characterId: string,
  playerId?: string,
  dataDir?: string,
): Promise<Campaign | null> {
  const campaign = await getCampaign(campaignId, playerId, dataDir);

  if (!campaign) {
    return null;
  }

  if (campaign.characterIds.includes(characterId)) {
    return campaign;
  }

  return updateCampaign(
    campaignId,
    {
      characterIds: [...campaign.characterIds, characterId],
    },
    playerId,
    dataDir,
  );
}

export async function deleteCampaign(
  id: string,
  playerId?: string,
  dataDir?: string,
): Promise<boolean> {
  const campaigns = await readJsonFile<Campaign[]>(FILE_NAME, [], dataDir);
  const nextCampaigns = campaigns.filter((campaign) => {
    if (campaign.id !== id) {
      return true;
    }
    if (playerId && normalizeCampaign(campaign).playerId !== playerId) {
      return true;
    }
    return false;
  });

  if (nextCampaigns.length === campaigns.length) {
    return false;
  }

  await writeJsonFile(FILE_NAME, nextCampaigns, dataDir);
  return true;
}
