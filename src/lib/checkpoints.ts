import { createId } from "./id";
import type {
  Campaign,
  CampaignCheckpoint,
  CampaignStatus,
  Character,
  CharacterSnapshot,
} from "./types";

export const MAX_CHECKPOINTS = 20;

export function snapshotCharacter(character: Character): CharacterSnapshot {
  return {
    level: character.level,
    experience: character.experience,
    stats: { ...character.stats },
    currentHp: character.currentHp,
    maxHp: character.maxHp,
    inventory: character.inventory.map((item) => ({ ...item })),
    gold: character.gold,
    equipment: Object.fromEntries(
      Object.entries(character.equipment).map(([slot, item]) => [
        slot,
        item ? { ...item, statBonuses: { ...item.statBonuses } } : undefined,
      ]),
    ) as CharacterSnapshot["equipment"],
    equipmentBag: character.equipmentBag.map((item) => ({
      ...item,
      statBonuses: { ...item.statBonuses },
    })),
    isDead: character.isDead,
  };
}

export function createCheckpoint(
  campaign: Pick<Campaign, "messages" | "sceneSummary" | "status">,
  characters: Character[],
): CampaignCheckpoint {
  const characterSnapshots: Record<string, CharacterSnapshot> = {};

  for (const character of characters) {
    characterSnapshots[character.id] = snapshotCharacter(character);
  }

  return {
    id: createId("save"),
    createdAt: new Date().toISOString(),
    messages: campaign.messages.map((message) => ({ ...message })),
    sceneSummary: campaign.sceneSummary,
    status: campaign.status,
    characterSnapshots,
  };
}

export function appendCheckpoint(
  checkpoints: CampaignCheckpoint[],
  checkpoint: CampaignCheckpoint,
): CampaignCheckpoint[] {
  const next = [...checkpoints, checkpoint];
  return next.length > MAX_CHECKPOINTS
    ? next.slice(next.length - MAX_CHECKPOINTS)
    : next;
}

export function latestCheckpoint(
  checkpoints: CampaignCheckpoint[],
): CampaignCheckpoint | null {
  return checkpoints.length > 0 ? checkpoints[checkpoints.length - 1]! : null;
}

export function restoreCharacterFromSnapshot(
  character: Character,
  snapshot: CharacterSnapshot,
): Character {
  return {
    ...character,
    level: snapshot.level,
    experience: snapshot.experience,
    stats: { ...snapshot.stats },
    currentHp: snapshot.currentHp,
    maxHp: snapshot.maxHp,
    inventory: snapshot.inventory.map((item) => ({ ...item })),
    gold: snapshot.gold ?? 0,
    equipment: snapshot.equipment ?? {},
    equipmentBag: (snapshot.equipmentBag ?? []).map((item) => ({ ...item })),
    isDead: snapshot.isDead,
    updatedAt: new Date().toISOString(),
  };
}

export function checkpointSummary(checkpoint: CampaignCheckpoint | null): string {
  if (!checkpoint) {
    return "No saved checkpoint yet.";
  }

  const when = new Date(checkpoint.createdAt).toLocaleString();
  return `Last save: ${when} · ${checkpoint.messages.length} log entries`;
}

export function normalizeCampaignStatus(value: unknown): CampaignStatus {
  if (value === "completed" || value === "failed" || value === "active") {
    return value;
  }

  return "active";
}
