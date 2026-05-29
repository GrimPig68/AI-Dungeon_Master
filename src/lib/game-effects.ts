import { computeRestHealAmount } from "./adventure-healing";
import type { ActionRollResult } from "./combat-resolve";
import { COMBAT_PATTERN } from "./combat-resolve";
import { resolveCampaignStory } from "./campaign-story";
import { applyProgressUpdates, evaluateCompletion } from "./completion";
import type { DmGamePayload } from "./dm-payload";
import { equipmentItemsFromGrants } from "./dm-payload";
import { addGold, goldFromMonsterDefeat } from "./economy";
import { addEquipmentToBag } from "./equipment";
import type { RandomEncounter } from "./loot";
import { applyDamage, applyHealing } from "./hit-points";
import {
  createCampaignMonster,
  extractDefeatedEnemyNames,
  inferThreatFromName,
  narrationSuggestsDefeat,
  scaledMonsterDamage,
  xpForMonsterDefeat,
} from "./monsters";
import type {
  Campaign,
  CampaignMonster,
  Character,
  EncounterType,
  EquipmentItem,
  InventoryItem,
} from "./types";
import { inventoryItemFromGrant } from "./dm-payload";
import { createId } from "./id";

export type TurnEffectSummary = {
  damageTaken: number;
  healingReceived: number;
  xpFromMonsters: number;
  goldEarned: number;
  equipmentAdded: EquipmentItem[];
  defeatedMonsters: string[];
  itemsAdded: InventoryItem[];
  itemsRemoved: string[];
  encounterType: EncounterType | null;
  merchantPresent: boolean;
  blacksmithPresent: boolean;
  campaignCompleted: boolean;
  completionReason: string | null;
  completionBlocked: boolean;
  completionBlockedReason: string | null;
  newMilestones: string[];
  heroDied: boolean;
};

function isCombatRoll(action: string, rollResult: ActionRollResult | null): boolean {
  return Boolean(rollResult && COMBAT_PATTERN.test(action));
}

export function rollOutcomeDamage(
  action: string,
  rollResult: ActionRollResult | null,
  partyLevel: number,
): number {
  if (!isCombatRoll(action, rollResult) || !rollResult) {
    return 0;
  }

  const base = scaledMonsterDamage(partyLevel, "standard");

  switch (rollResult.outcomeLabel) {
    case "Critical fail":
      return base + 2;
    case "Fail":
      return base;
    case "Partial":
      return Math.max(1, base - 1);
    default:
      return 0;
  }
}

export function rollOutcomeMonsterXp(
  action: string,
  rollResult: ActionRollResult | null,
  partyLevel: number,
): number {
  if (!isCombatRoll(action, rollResult) || !rollResult) {
    return 0;
  }

  if (
    rollResult.outcomeLabel === "Strong success" ||
    rollResult.outcomeLabel === "Critical success"
  ) {
    return xpForMonsterDefeat(partyLevel, "standard");
  }

  if (rollResult.outcomeLabel === "Success") {
    return xpForMonsterDefeat(partyLevel, "minion");
  }

  return 0;
}

function mergeInventoryItems(
  inventory: InventoryItem[],
  additions: InventoryItem[],
): InventoryItem[] {
  const next = inventory.map((item) => ({ ...item }));

  for (const addition of additions) {
    const existing = next.find(
      (item) => item.name.toLowerCase() === addition.name.toLowerCase(),
    );

    if (existing) {
      existing.quantity += addition.quantity;
      if (addition.description && !existing.description) {
        existing.description = addition.description;
      }
      continue;
    }

    next.push({ ...addition, id: addition.id || createId("item") });
  }

  return next;
}

function removeInventoryItems(
  inventory: InventoryItem[],
  names: string[],
): InventoryItem[] {
  if (names.length === 0) {
    return inventory;
  }

  const lowered = names.map((name) => name.toLowerCase());
  const next: InventoryItem[] = [];

  for (const item of inventory) {
    const matchIndex = lowered.indexOf(item.name.toLowerCase());
    if (matchIndex === -1) {
      next.push(item);
      continue;
    }

    lowered.splice(matchIndex, 1);
  }

  return next;
}

function markDefeatedMonsters(
  monsters: CampaignMonster[],
  defeatedNames: string[],
): { monsters: CampaignMonster[]; newlyDefeated: CampaignMonster[] } {
  if (defeatedNames.length === 0) {
    return { monsters, newlyDefeated: [] };
  }

  const lowered = defeatedNames.map((name) => name.toLowerCase());
  const newlyDefeated: CampaignMonster[] = [];
  const next = monsters.map((monster) => {
    if (monster.defeated) {
      return monster;
    }

    const matches = lowered.some(
      (name) =>
        monster.name.toLowerCase().includes(name) ||
        name.includes(monster.name.toLowerCase()),
    );

    if (!matches) {
      return monster;
    }

    const defeated = { ...monster, defeated: true };
    newlyDefeated.push(defeated);
    return defeated;
  });

  return { monsters: next, newlyDefeated };
}

function addNewMonsters(
  monsters: CampaignMonster[],
  payload: DmGamePayload,
  partyLevel: number,
): CampaignMonster[] {
  const next = [...monsters];

  for (const enemy of payload.newEnemies) {
    if (!enemy.name.trim()) {
      continue;
    }

    const exists = next.some(
      (monster) =>
        !monster.defeated &&
        monster.name.toLowerCase() === enemy.name.toLowerCase(),
    );

    if (exists) {
      continue;
    }

    next.push(
      createCampaignMonster(
        enemy.name,
        partyLevel,
        enemy.threat ?? inferThreatFromName(enemy.name),
      ),
    );
  }

  return next;
}

function inferDefeatsFromNarration(
  narration: string,
  monsters: CampaignMonster[],
): string[] {
  if (!narrationSuggestsDefeat(narration)) {
    return [];
  }

  const extracted = extractDefeatedEnemyNames(narration);
  const activeNames = monsters.filter((m) => !m.defeated).map((m) => m.name);
  const matches = [...extracted];

  for (const active of activeNames) {
    if (
      narration.toLowerCase().includes(active.toLowerCase()) &&
      !matches.some((name) => name.toLowerCase() === active.toLowerCase())
    ) {
      matches.push(active);
    }
  }

  return matches;
}

export function applyTurnEffects(
  character: Character,
  campaign: Campaign,
  payload: DmGamePayload,
  options?: {
    rollResult?: ActionRollResult | null;
    action?: string;
    narrationFallback?: string;
    parentOverride?: boolean;
  },
): {
  character: Character;
  campaign: Campaign;
  summary: TurnEffectSummary;
} {
  const partyLevel = character.level;
  let currentHp = character.currentHp;
  let isDead = character.isDead;
  let inventory = [...character.inventory];
  let gold = character.gold;
  let equipmentBag = [...character.equipmentBag];
  let activeMonsters = [...campaign.activeMonsters];

  const rollDamage = rollOutcomeDamage(
    options?.action ?? "",
    options?.rollResult ?? null,
    partyLevel,
  );
  const totalDamage = payload.damage + rollDamage;

  if (totalDamage > 0) {
    const damaged = applyDamage(currentHp, totalDamage);
    currentHp = damaged.currentHp;
    isDead = damaged.isDead;
  }

  const activeThreatCount = activeMonsters.filter((monster) => !monster.defeated)
    .length;
  const restHeal = computeRestHealAmount(character, options?.action ?? "", {
    activeThreatCount,
    rollResult: options?.rollResult ?? null,
  });
  const totalHealing = payload.healing + restHeal;

  if (totalHealing > 0 && !isDead) {
    currentHp = applyHealing(currentHp, character.maxHp, totalHealing);
  }

  const itemsAdded = payload.itemsGranted.map(inventoryItemFromGrant);
  inventory = mergeInventoryItems(inventory, itemsAdded);
  inventory = removeInventoryItems(inventory, payload.itemsRemoved);

  const equipmentAdded = equipmentItemsFromGrants(payload.equipmentGranted);
  let characterWithBag = addEquipmentToBag(
    { ...character, currentHp, isDead, inventory, gold, equipmentBag },
    equipmentAdded,
  );
  equipmentBag = characterWithBag.equipmentBag;

  if (payload.goldGranted > 0) {
    characterWithBag = addGold(characterWithBag, payload.goldGranted);
    gold = characterWithBag.gold;
  }

  activeMonsters = addNewMonsters(activeMonsters, payload, partyLevel);

  let defeatedNames = [...payload.defeatedEnemies];
  if (defeatedNames.length === 0 && options?.narrationFallback) {
    defeatedNames = inferDefeatsFromNarration(
      options.narrationFallback,
      activeMonsters,
    );
  }

  const defeatResult = markDefeatedMonsters(activeMonsters, defeatedNames);
  activeMonsters = defeatResult.monsters;

  let xpFromMonsters = 0;
  let goldFromDefeats = 0;
  for (const monster of defeatResult.newlyDefeated) {
    xpFromMonsters += xpForMonsterDefeat(partyLevel, monster.threat);
    goldFromDefeats += goldFromMonsterDefeat(partyLevel, monster.threat);
  }

  if (goldFromDefeats > 0) {
    characterWithBag = addGold(characterWithBag, goldFromDefeats);
    gold = characterWithBag.gold;
  }

  if (xpFromMonsters === 0) {
    xpFromMonsters = rollOutcomeMonsterXp(
      options?.action ?? "",
      options?.rollResult ?? null,
      partyLevel,
    );
  }

  const updatedCharacter: Character = {
    ...characterWithBag,
    currentHp,
    isDead,
    inventory,
    gold,
    equipmentBag,
    updatedAt: new Date().toISOString(),
  };

  const story = resolveCampaignStory(campaign);
  const progress = applyProgressUpdates(campaign, payload, story ?? undefined);
  const completion = evaluateCompletion(
    campaign,
    payload,
    story ?? undefined,
    progress,
    { parentOverride: options?.parentOverride },
  );

  const campaignCompleted = completion.allowed;
  const updatedCampaign: Campaign = {
    ...campaign,
    activeMonsters,
    completedMilestones: progress.completedMilestones,
    turnCount: progress.turnCount,
    objectiveProgress: progress.objectiveProgress,
    status: campaignCompleted ? "completed" : campaign.status,
    completionSummary: campaignCompleted
      ? payload.completionReason ?? "The adventure reached its conclusion."
      : campaign.completionSummary,
    updatedAt: new Date().toISOString(),
  };

  return {
    character: updatedCharacter,
    campaign: updatedCampaign,
    summary: {
      damageTaken: totalDamage,
      healingReceived: totalHealing,
      xpFromMonsters,
      goldEarned: payload.goldGranted + goldFromDefeats,
      equipmentAdded,
      defeatedMonsters: defeatResult.newlyDefeated.map((monster) => monster.name),
      itemsAdded,
      itemsRemoved: payload.itemsRemoved,
      encounterType: payload.encounterType,
      merchantPresent: payload.merchantPresent,
      blacksmithPresent: payload.blacksmithPresent,
      campaignCompleted,
      completionReason: payload.completionReason,
      completionBlocked:
        payload.campaignComplete && !completion.allowed && !options?.parentOverride,
      completionBlockedReason: completion.blockedReason,
      newMilestones: progress.newMilestones,
      heroDied: isDead,
    },
  };
}

export function applyEncounterBonus(
  character: Character,
  campaign: Campaign,
  encounter: RandomEncounter,
): {
  character: Character;
  campaign: Campaign;
  notices: string[];
} {
  const notices: string[] = [];
  let nextCharacter = character;
  let nextCampaign = campaign;

  if (encounter.type === "combat" && encounter.enemyName) {
    nextCampaign = {
      ...campaign,
      activeMonsters: addNewMonsters(
        campaign.activeMonsters,
        {
          narration: "",
          damage: 0,
          healing: 0,
          defeatedEnemies: [],
          itemsGranted: [],
          itemsRemoved: [],
          newEnemies: [
            {
              name: encounter.enemyName,
              threat: encounter.enemyThreat ?? "standard",
            },
          ],
          goldGranted: 0,
          equipmentGranted: [],
          encounterType: "combat",
          merchantPresent: false,
          blacksmithPresent: false,
          campaignComplete: false,
          completionReason: null,
          milestoneReached: null,
          milestonesReached: [],
          objectiveProgress: null,
        },
        character.level,
      ),
      updatedAt: new Date().toISOString(),
    };
    notices.push(`${encounter.enemyName} appears!`);
  }

  if (encounter.type === "treasure") {
    if (encounter.goldReward && encounter.goldReward > 0) {
      nextCharacter = addGold(nextCharacter, encounter.goldReward);
      notices.push(`Found ${encounter.goldReward} gold`);
    }
    if (encounter.equipmentDrop) {
      nextCharacter = addEquipmentToBag(nextCharacter, [encounter.equipmentDrop]);
      notices.push(`Found ${encounter.equipmentDrop.name}`);
    }
  }

  if (encounter.type === "merchant") {
    notices.push("A merchant is nearby — open the shop when ready.");
  }

  if (encounter.type === "blacksmith") {
    notices.push("A blacksmith can enhance your gear.");
  }

  if (encounter.type === "rest") {
    notices.push("A safe rest spot — resting may restore HP.");
  }

  return { character: nextCharacter, campaign: nextCampaign, notices };
}
