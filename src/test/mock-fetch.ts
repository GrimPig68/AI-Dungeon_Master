import { vi } from "vitest";
import type { Player } from "@/lib/types";

export const mockPlayer: Player = {
  id: "player_test",
  name: "Family",
  createdAt: "2026-01-01T00:00:00.000Z",
};

type MockGameEffects = {
  narration?: string;
  damage?: number;
  healing?: number;
  defeatedEnemies?: string[];
  itemsGranted?: Array<{ name: string; quantity?: number }>;
  itemsRemoved?: string[];
  newEnemies?: Array<{ name: string }>;
  goldGranted?: number;
  equipmentGranted?: Array<{ name: string; slot?: string }>;
  encounterType?: string | null;
  merchantPresent?: boolean;
  blacksmithPresent?: boolean;
  campaignComplete?: boolean;
  completionReason?: string | null;
  milestoneReached?: string | null;
  milestonesReached?: string[];
  objectiveProgress?: number | null;
};

type MockFetchOptions = {
  dmResponse?: string;
  dmGameEffects?: MockGameEffects;
  dmError?: { error: string; status?: number };
  storyResponse?: {
    title?: string;
    openingNarration?: string;
    hook?: string;
    setting?: string;
    objective?: string;
    starter?: string;
  };
  storyError?: { error: string; status?: number };
  players?: Player[];
  seedCharacters?: Array<{
    id?: string;
    characterName?: string;
    characterClass?: string;
    campaignId?: string | null;
  }>;
  campaigns?: Array<{
    id: string;
    playerId?: string;
    name: string;
    scenarioName: string;
    scenarioStarter: string;
    characterIds: string[];
    messages: Array<{ speaker: string; text: string; tone?: string }>;
    sceneSummary: string;
    status?: string;
    checkpoints?: unknown[];
    activeMonsters?: unknown[];
    completionSummary?: string;
    completedMilestones?: string[];
    turnCount?: number;
    objectiveProgress?: number;
    createdAt: string;
    updatedAt: string;
  }>;
};

function createDefaultCampaign() {
  return {
    id: "camp_test",
    playerId: mockPlayer.id,
    name: "Test campaign",
    scenarioName: "Runeveil Archive",
    scenarioStarter: "Start Runeveil Archive.",
    characterIds: [] as string[],
    messages: [] as Array<{ speaker: string; text: string; tone?: string }>,
    sceneSummary: "",
    status: "active",
    checkpoints: [] as unknown[],
    activeMonsters: [] as unknown[],
    completionSummary: "",
    completedMilestones: [
      "find-rune-clue",
      "reach-sealed-vault",
      "confront-rune-warden",
    ],
    turnCount: 19,
    objectiveProgress: 90,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function parsePlayerId(url: string): string | null {
  return new URL(url, "http://localhost").searchParams.get("playerId");
}

export function createAppFetchMock(options: MockFetchOptions = {}) {
  const players = options.players ?? [mockPlayer];
  const campaign = createDefaultCampaign();
  const seedList =
    options.seedCharacters ??
    ([
      {
        id: "hero_default",
        characterName: "Rook",
        characterClass: "warrior",
      },
    ] as MockFetchOptions["seedCharacters"]);
  const characters: Array<{
    id: string;
    playerId: string;
    playerName: string;
    characterName: string;
    characterClass: string;
    level: number;
    experience: number;
    currentHp: number;
    maxHp: number;
    gold: number;
    inventory: Array<{ id: string; name: string; quantity: number }>;
    equipment: Record<string, unknown>;
    equipmentBag: unknown[];
    isDead: boolean;
    campaignId: string | null;
    stats: Record<string, number>;
    createdAt: string;
    updatedAt: string;
  }> = (seedList ?? []).map((seed, index) => {
    const maxHp = 12;
    const id = seed.id ?? `hero_seed_${index + 1}`;
    const campaignId =
      seed.campaignId === undefined ? campaign.id : seed.campaignId;
    if (campaignId) {
      campaign.characterIds.push(id);
    }
    return {
      id,
      playerId: mockPlayer.id,
      playerName: mockPlayer.name,
      characterName: seed.characterName ?? "Mira",
      characterClass: seed.characterClass ?? "warrior",
      level: 1,
      experience: 0,
      currentHp: maxHp,
      maxHp,
      gold: 10,
      inventory: [],
      equipment: {},
      equipmentBag: [],
      isDead: false,
      campaignId,
      stats: {
        might: 14,
        agility: 12,
        grit: 12,
        wits: 10,
        insight: 10,
        spirit: 10,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const method = init?.method ?? "GET";
    const playerId = parsePlayerId(url);
    const characterIdMatch = url.match(/\/api\/characters\/([^/?]+)/);
    const characterId = characterIdMatch?.[1];

    if (url.includes("/api/players") && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}")) as { name?: string };
      const player: Player = {
        id: `player_${players.length + 1}`,
        name: body.name?.trim() || "Player",
        createdAt: new Date().toISOString(),
      };
      players.push(player);
      return Response.json({ player }, { status: 201 });
    }

    if (url.includes("/api/players")) {
      return Response.json({ players });
    }

    if (characterId && method === "PATCH") {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        playerId?: string;
        addExperience?: number;
        levelUp?: { statKey?: string };
        currentHp?: number;
        maxHp?: number;
        inventory?: Array<{ id: string; name: string; quantity: number }>;
        isDead?: boolean;
        restoreSnapshot?: {
          level?: number;
          experience?: number;
          stats?: Record<string, number>;
          currentHp?: number;
          maxHp?: number;
          inventory?: Array<{ id: string; name: string; quantity: number }>;
          isDead?: boolean;
        };
      };
      const character = characters.find((entry) => entry.id === characterId);
      if (!character) {
        return Response.json({ error: "Character not found." }, { status: 404 });
      }

      if (body.restoreSnapshot) {
        Object.assign(character, body.restoreSnapshot);
        character.updatedAt = new Date().toISOString();
        return Response.json({ character: { ...character } });
      }

      if (typeof body.currentHp === "number") {
        character.currentHp = body.currentHp;
        character.isDead = body.isDead ?? character.currentHp <= 0;
      }
      if (typeof body.maxHp === "number") {
        character.maxHp = body.maxHp;
      }
      if (Array.isArray(body.inventory)) {
        character.inventory = body.inventory;
      }

      if (typeof body.addExperience === "number" && body.addExperience > 0) {
        character.experience += Math.floor(body.addExperience);
        character.updatedAt = new Date().toISOString();
        return Response.json({ character: { ...character } });
      }

      if (body.levelUp?.statKey) {
        character.level += 1;
        const statKey = body.levelUp.statKey;
        const gain = statKey === "might" || statKey === "wits" ? 2 : 1;
        character.stats[statKey] = Math.min(
          18,
          (character.stats[statKey] ?? 10) + gain,
        );
        character.experience = Math.max(0, character.experience - 100 * (character.level - 1));
        character.maxHp += 3;
        character.currentHp = character.maxHp;
        character.isDead = false;
        character.updatedAt = new Date().toISOString();
        return Response.json({ character: { ...character } });
      }

      character.updatedAt = new Date().toISOString();
      return Response.json({ character: { ...character } });
    }

    if (url.includes("/api/characters") && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        playerId?: string;
        playerName?: string;
        characterName?: string;
        characterClass?: string;
        role?: string;
        campaignId?: string;
        stats?: Record<string, number>;
      };
      const maxHp = 12;
      const character = {
        id: `hero_${characters.length + 1}`,
        playerId: body.playerId ?? mockPlayer.id,
        playerName: body.playerName ?? "Player",
        characterName: body.characterName ?? "Hero",
        characterClass: body.characterClass ?? body.role ?? "warrior",
        level: 1,
        experience: 0,
        currentHp: maxHp,
        maxHp,
        gold: 10,
        inventory: [],
        equipment: {},
        equipmentBag: [],
        isDead: false,
        campaignId: body.campaignId ?? null,
        stats: body.stats ?? {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      characters.push(character);
      if (body.campaignId) {
        if (!campaign.characterIds.includes(character.id)) {
          campaign.characterIds.push(character.id);
        }
      }
      return Response.json({ character }, { status: 201 });
    }

    if (url.includes("/api/characters")) {
      if (!playerId) {
        return Response.json(
          { error: "A player profile is required." },
          { status: 400 },
        );
      }

      const campaignId = new URL(url, "http://localhost").searchParams.get(
        "campaignId",
      );
      const filtered = campaignId
        ? characters.filter(
            (character) =>
              character.campaignId === campaignId ||
              campaign.characterIds.includes(character.id),
          )
        : characters;
      return Response.json({ characters: filtered });
    }

    if (url.includes("/api/campaigns") && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        messages?: Array<{ speaker: string; text: string }>;
        characterIds?: string[];
        storyTitle?: string;
        generatedAt?: string | null;
        genre?: string;
        setting?: string;
        objective?: string;
        milestones?: Array<{ id: string; label: string }>;
        scenarioName?: string;
        scenarioStarter?: string;
      };
      Object.assign(campaign, {
        messages: body.messages ?? campaign.messages,
        characterIds: Array.isArray(body.characterIds)
          ? body.characterIds
          : campaign.characterIds,
        storyTitle: body.storyTitle,
        generatedAt: body.generatedAt,
        genre: body.genre,
        setting: body.setting,
        objective: body.objective,
        milestones: body.milestones,
        scenarioName: body.scenarioName ?? campaign.scenarioName,
        scenarioStarter: body.scenarioStarter ?? campaign.scenarioStarter,
      });
      return Response.json(
        {
          campaign: {
            ...campaign,
          },
        },
        { status: 201 },
      );
    }

    if (url.includes("/api/campaigns/") && method === "PATCH") {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        saveCheckpoint?: boolean;
        restoreCheckpoint?: boolean;
        messages?: Array<{ speaker: string; text: string; tone?: string }>;
        characterIds?: string[];
        sceneSummary?: string;
        status?: string;
        completionSummary?: string;
        activeMonsters?: unknown[];
        completedMilestones?: string[];
        turnCount?: number;
        objectiveProgress?: number;
      };
      if (body.saveCheckpoint) {
        campaign.checkpoints = [
          {
            id: "save_1",
            createdAt: new Date().toISOString(),
            messages: campaign.messages,
            sceneSummary: campaign.sceneSummary,
            status: campaign.status,
            characterSnapshots: Object.fromEntries(
              characters.map((character) => [
                character.id,
                {
                  level: character.level,
                  experience: character.experience,
                  stats: character.stats,
                  currentHp: character.currentHp,
                  maxHp: character.maxHp,
                  inventory: character.inventory,
                  isDead: character.isDead,
                },
              ]),
            ),
          },
        ];
      }
      if (Array.isArray(body.messages)) {
        campaign.messages = body.messages;
      }
      if (Array.isArray(body.characterIds)) {
        campaign.characterIds = body.characterIds;
      }
      if (typeof body.sceneSummary === "string") {
        campaign.sceneSummary = body.sceneSummary;
      }
      if (
        body.status === "active" ||
        body.status === "completed" ||
        body.status === "failed"
      ) {
        campaign.status = body.status;
      }
      if (typeof body.completionSummary === "string") {
        campaign.completionSummary = body.completionSummary;
      }
      if (Array.isArray(body.completedMilestones)) {
        campaign.completedMilestones = body.completedMilestones;
      }
      if (typeof body.turnCount === "number") {
        campaign.turnCount = body.turnCount;
      }
      if (typeof body.objectiveProgress === "number") {
        campaign.objectiveProgress = body.objectiveProgress;
      }
      if (Array.isArray(body.activeMonsters)) {
        campaign.activeMonsters = body.activeMonsters;
      }
      if (Array.isArray(body.completedMilestones)) {
        campaign.completedMilestones = body.completedMilestones;
      }
      if (typeof body.turnCount === "number") {
        campaign.turnCount = body.turnCount;
      }
      if (typeof body.objectiveProgress === "number") {
        campaign.objectiveProgress = body.objectiveProgress;
      }
      campaign.updatedAt = new Date().toISOString();
      return Response.json({ campaign: { ...campaign } });
    }

    if (url.includes("/api/story/generate") && options.storyError) {
      return Response.json(
        { error: options.storyError.error },
        { status: options.storyError.status ?? 503 },
      );
    }

    if (url.includes("/api/story/generate")) {
      const story = {
        title: options.storyResponse?.title ?? "Lantern Signal Case",
        hook:
          options.storyResponse?.hook ??
          "A missing keeper and a blinking lighthouse code",
        setting: options.storyResponse?.setting ?? "Storm coast observatory",
        openingNarration:
          options.storyResponse?.openingNarration ??
          "Rain needles the cliff road while the lighthouse repeats three slow flashes. What do you do first: inspect the signal log, climb to the lamp room, or question the dockhand?",
        objective:
          options.storyResponse?.objective ??
          "Decode the lighthouse signal and find the missing keeper",
        milestones: [
          { id: "read-signal-log", label: "Read the signal log" },
          { id: "reach-lamp-room", label: "Reach the lamp room" },
        ],
        suggestedLength: "medium" as const,
        minTurnsBeforeCompletion: 10,
        starter:
          options.storyResponse?.starter ??
          "Start Lantern Signal Case. My hero inspects the signal log.",
      };

      return Response.json({ story, parseFailed: false });
    }

    if (url.includes("/api/campaigns")) {
      if (!playerId) {
        return Response.json(
          { error: "A player profile is required." },
          { status: 400 },
        );
      }

      const listedCampaigns =
        options.campaigns ??
        (campaign.messages.length > 0 || campaign.status !== "active"
          ? [{ ...campaign }]
          : []);
      return Response.json({ campaigns: listedCampaigns });
    }

    if (url.includes("/api/dm") && options.dmError) {
      return Response.json(
        { error: options.dmError.error },
        { status: options.dmError.status ?? 503 },
      );
    }

    if (url.includes("/api/dm")) {
      const narration =
        options.dmGameEffects?.narration ??
        options.dmResponse ??
        "The storyteller nods and continues.";
      const gameEffects = {
        narration,
        damage: options.dmGameEffects?.damage ?? 0,
        healing: options.dmGameEffects?.healing ?? 0,
        defeatedEnemies: options.dmGameEffects?.defeatedEnemies ?? [],
        itemsGranted: options.dmGameEffects?.itemsGranted ?? [],
        itemsRemoved: options.dmGameEffects?.itemsRemoved ?? [],
        newEnemies: options.dmGameEffects?.newEnemies ?? [],
        goldGranted: options.dmGameEffects?.goldGranted ?? 0,
        equipmentGranted: options.dmGameEffects?.equipmentGranted ?? [],
        encounterType: options.dmGameEffects?.encounterType ?? null,
        merchantPresent: options.dmGameEffects?.merchantPresent ?? false,
        blacksmithPresent: options.dmGameEffects?.blacksmithPresent ?? false,
        campaignComplete: options.dmGameEffects?.campaignComplete ?? false,
        completionReason: options.dmGameEffects?.completionReason ?? null,
        milestoneReached: options.dmGameEffects?.milestoneReached ?? null,
        milestonesReached: options.dmGameEffects?.milestonesReached ?? [],
        objectiveProgress: options.dmGameEffects?.objectiveProgress ?? null,
      };

      return Response.json({
        response: narration,
        gameEffects,
        parseFailed: options.dmGameEffects ? false : true,
      });
    }

    return Response.json({});
  });
}
