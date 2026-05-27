import { DEFAULT_ADVENTURE_IMAGE, findGenreById } from "./genres";
import {
  findScenarioByName,
  type ScenarioCard,
  type ScenarioMilestone,
} from "./scenarios";
import type { AdventureGenre, Campaign, CampaignMilestone, ScenarioLength } from "./types";

export type CampaignStoryContext = {
  title: string;
  hook: string;
  setting: string;
  objective: string;
  milestones: ScenarioMilestone[];
  minTurnsBeforeCompletion: number;
  suggestedLength: ScenarioLength;
  starter: string;
  intro: string;
  isGenerated: boolean;
  genre?: AdventureGenre | null;
};

export type CampaignDisplay = {
  title: string;
  detail: string;
  image: string;
  imageAlt: string;
  className: string;
  ringClassName: string;
};

const FALLBACK_DISPLAY: CampaignDisplay = {
  title: "Adventure",
  detail: "Your story continues.",
  image: DEFAULT_ADVENTURE_IMAGE,
  imageAlt: "Adventure hero scene",
  className: "from-indigo-200 via-violet-100 to-amber-100 text-indigo-950",
  ringClassName: "ring-indigo-400",
};

export function resolveCampaignStory(campaign: Campaign): CampaignStoryContext | null {
  if (campaign.generatedAt && campaign.storyTitle) {
    return {
      title: campaign.storyTitle,
      hook: campaign.storyHook ?? "",
      setting: campaign.setting ?? "",
      objective: campaign.objective ?? campaign.storyHook ?? "",
      milestones: campaign.milestones ?? [],
      minTurnsBeforeCompletion: campaign.minTurnsBeforeCompletion ?? 10,
      suggestedLength: campaign.suggestedLength ?? "medium",
      starter: campaign.scenarioStarter,
      intro: campaign.messages[0]?.text ?? "",
      isGenerated: true,
      genre: campaign.genre ?? null,
    };
  }

  const scenario = findScenarioByName(campaign.scenarioName);
  if (!scenario) {
    return null;
  }

  return storyContextFromScenario(scenario, campaign.scenarioStarter);
}

export function storyContextFromScenario(
  scenario: ScenarioCard,
  starter?: string,
): CampaignStoryContext {
  return {
    title: scenario.name,
    hook: scenario.detail,
    setting: scenario.detail,
    objective: scenario.objective,
    milestones: scenario.milestones,
    minTurnsBeforeCompletion: scenario.minTurnsBeforeCompletion,
    suggestedLength: scenario.suggestedLength,
    starter: starter ?? scenario.starter,
    intro: scenario.intro,
    isGenerated: false,
  };
}

export function resolveStoryFromRequestContext(input: {
  scenarioName?: string;
  scenarioStarter?: string;
  storyTitle?: string;
  storyHook?: string;
  setting?: string;
  objective?: string;
  milestones?: CampaignMilestone[];
  generatedAt?: string | null;
  minTurnsBeforeCompletion?: number;
  suggestedLength?: ScenarioLength;
}): CampaignStoryContext | null {
  if (input.generatedAt && input.storyTitle) {
    return {
      title: input.storyTitle,
      hook: input.storyHook ?? "",
      setting: input.setting ?? "",
      objective: input.objective ?? input.storyHook ?? "",
      milestones: input.milestones ?? [],
      minTurnsBeforeCompletion: input.minTurnsBeforeCompletion ?? 10,
      suggestedLength: input.suggestedLength ?? "medium",
      starter: input.scenarioStarter ?? "",
      intro: "",
      isGenerated: true,
    };
  }

  if (!input.scenarioName) {
    return null;
  }

  return resolveCampaignStory({
    id: "",
    playerId: "",
    name: "",
    scenarioName: input.scenarioName,
    scenarioStarter: input.scenarioStarter ?? "",
    characterIds: [],
    messages: [],
    sceneSummary: "",
    status: "active",
    checkpoints: [],
    activeMonsters: [],
    completionSummary: "",
    completedMilestones: [],
    turnCount: 0,
    objectiveProgress: 0,
    createdAt: "",
    updatedAt: "",
  });
}

export function resolveCampaignDisplay(campaign: Campaign): CampaignDisplay {
  if (campaign.generatedAt && campaign.storyTitle) {
    const genre = findGenreById(campaign.genre);
    if (genre) {
      return {
        title: campaign.storyTitle,
        detail: campaign.storyHook || campaign.setting || genre.detail,
        image: genre.image,
        imageAlt: genre.imageAlt,
        className: genre.className,
        ringClassName: genre.ringClassName,
      };
    }

    return {
      ...FALLBACK_DISPLAY,
      title: campaign.storyTitle,
      detail: campaign.storyHook || campaign.setting || FALLBACK_DISPLAY.detail,
    };
  }

  const scenario = findScenarioByName(campaign.scenarioName);
  if (scenario) {
    return {
      title: scenario.name,
      detail: scenario.detail,
      image: scenario.image,
      imageAlt: scenario.imageAlt,
      className: scenario.className,
      ringClassName: scenario.ringClassName,
    };
  }

  return {
    ...FALLBACK_DISPLAY,
    title: campaign.scenarioName || campaign.name,
    detail: campaign.sceneSummary || FALLBACK_DISPLAY.detail,
  };
}
