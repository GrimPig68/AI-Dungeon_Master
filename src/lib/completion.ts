import type { CampaignStoryContext } from "./campaign-story";
import type { DmGamePayload } from "./dm-payload";
import type { ScenarioMilestone } from "./scenarios";
import type { Campaign, ScenarioLength } from "./types";

export type CompletionGuardResult = {
  allowed: boolean;
  blockedReason: string | null;
};

export type ProgressUpdateResult = {
  completedMilestones: string[];
  objectiveProgress: number;
  turnCount: number;
  newMilestones: string[];
};

export function clampObjectiveProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.floor(value)));
}

export function milestoneIds(milestones: ScenarioMilestone[]): string[] {
  return milestones.map((milestone) => milestone.id);
}

export function getStoryCompletionRules(
  story: Pick<
    CampaignStoryContext,
    "suggestedLength" | "minTurnsBeforeCompletion" | "milestones"
  >,
): { minTurnsBeforeCompletion: number; requiredMilestones: number } {
  switch (story.suggestedLength) {
    case "short":
      return {
        minTurnsBeforeCompletion: story.minTurnsBeforeCompletion,
        requiredMilestones: 2,
      };
    case "medium":
      return {
        minTurnsBeforeCompletion: story.minTurnsBeforeCompletion,
        requiredMilestones: 3,
      };
    case "long":
      return {
        minTurnsBeforeCompletion: story.minTurnsBeforeCompletion,
        requiredMilestones: story.milestones.length,
      };
  }
}

export function applyProgressUpdates(
  campaign: Campaign,
  payload: DmGamePayload,
  story?: Pick<CampaignStoryContext, "milestones">,
): ProgressUpdateResult {
  const validIds = story ? milestoneIds(story.milestones) : [];
  const completedMilestones = mergeMilestones(
    campaign.completedMilestones,
    payload,
    validIds,
  );

  const payloadProgress =
    typeof payload.objectiveProgress === "number"
      ? clampObjectiveProgress(payload.objectiveProgress)
      : null;

  const objectiveProgress =
    payloadProgress != null
      ? Math.max(campaign.objectiveProgress, payloadProgress)
      : campaign.objectiveProgress;

  const newMilestones = completedMilestones.filter(
    (id) => !campaign.completedMilestones.includes(id),
  );

  return {
    completedMilestones,
    objectiveProgress,
    turnCount: campaign.turnCount + 1,
    newMilestones,
  };
}

export function mergeMilestones(
  completed: string[],
  payload: DmGamePayload,
  validIds: string[],
): string[] {
  const next = [...completed];
  const toAdd: string[] = [];

  if (typeof payload.milestoneReached === "string" && payload.milestoneReached.trim()) {
    toAdd.push(payload.milestoneReached.trim());
  }

  if (Array.isArray(payload.milestonesReached)) {
    for (const entry of payload.milestonesReached) {
      if (typeof entry === "string" && entry.trim()) {
        toAdd.push(entry.trim());
      }
    }
  }

  for (const id of toAdd) {
    if ((validIds.length === 0 || validIds.includes(id)) && !next.includes(id)) {
      next.push(id);
    }
  }

  return next;
}

export function evaluateCompletion(
  campaign: Campaign,
  payload: DmGamePayload,
  story: CampaignStoryContext | undefined,
  progress: Pick<Campaign, "completedMilestones" | "objectiveProgress" | "turnCount">,
  options?: { parentOverride?: boolean },
): CompletionGuardResult {
  if (!payload.campaignComplete) {
    return { allowed: false, blockedReason: null };
  }

  if (options?.parentOverride) {
    return { allowed: true, blockedReason: null };
  }

  if (!story) {
    return {
      allowed: false,
      blockedReason: "The story isn't ready to conclude yet",
    };
  }

  const rules = getStoryCompletionRules(story);

  if (progress.turnCount < rules.minTurnsBeforeCompletion) {
    return {
      allowed: false,
      blockedReason: "The story isn't ready to conclude yet",
    };
  }

  const finalMilestoneId = story.milestones.at(-1)?.id;
  const finalReached = finalMilestoneId
    ? progress.completedMilestones.includes(finalMilestoneId)
    : false;
  const enoughMilestones =
    progress.completedMilestones.length >= rules.requiredMilestones;
  const enoughProgress = progress.objectiveProgress >= 80;

  if (!enoughMilestones && !enoughProgress) {
    return {
      allowed: false,
      blockedReason: "Major story beats remain unfinished",
    };
  }

  if (!finalReached && !enoughProgress) {
    return {
      allowed: false,
      blockedReason: "The final challenge hasn't been resolved yet",
    };
  }

  return { allowed: true, blockedReason: null };
}

export function formatMilestoneStatus(
  milestones: ScenarioMilestone[],
  completedMilestones: string[],
): string {
  return milestones
    .map((milestone) => {
      const done = completedMilestones.includes(milestone.id);
      return `${done ? "✅" : "⬜"} ${milestone.id}: ${milestone.label}`;
    })
    .join("\n");
}

export function pacingGuidance(
  turnCount: number,
  minTurns: number,
): string {
  if (turnCount <= Math.max(2, Math.floor(minTurns * 0.35))) {
    return "Early act — establish setting, stakes, and the first lead.";
  }

  if (turnCount < minTurns) {
    return "Middle act — add complications, setbacks, and meaningful choices.";
  }

  return "Late act — build toward the climax; completion is allowed when fiction supports it.";
}
