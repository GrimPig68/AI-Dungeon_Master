export type StatBlock = {
  might: number;
  agility: number;
  grit: number;
  wits: number;
  insight: number;
  spirit: number;
};

export type InventoryItem = {
  id: string;
  name: string;
  description?: string;
  quantity: number;
};

export type EquipmentSlot = "weapon" | "armor" | "boots" | "accessory" | "offhand";

export type ItemRarity = "common" | "uncommon" | "rare" | "legendary";

export type EquipmentItem = {
  id: string;
  name: string;
  slot: EquipmentSlot;
  description?: string;
  statBonuses: Partial<StatBlock>;
  rarity: ItemRarity;
  enhancementLevel?: number;
  buyPrice?: number;
  sellPrice?: number;
};

export type CharacterEquipment = Partial<Record<EquipmentSlot, EquipmentItem>>;

export type EncounterType =
  | "combat"
  | "merchant"
  | "blacksmith"
  | "treasure"
  | "rest";

export type CampaignStatus = "active" | "completed" | "failed";

export type MonsterThreat = "minion" | "standard" | "elite" | "boss";

export type CampaignMonster = {
  id: string;
  name: string;
  threat: MonsterThreat;
  level: number;
  defeated: boolean;
};

export type CharacterSnapshot = {
  level: number;
  experience: number;
  stats: StatBlock;
  currentHp: number;
  maxHp: number;
  inventory: InventoryItem[];
  gold: number;
  equipment: CharacterEquipment;
  equipmentBag: EquipmentItem[];
  isDead: boolean;
};

export type CampaignCheckpoint = {
  id: string;
  createdAt: string;
  messages: AdventureMessage[];
  sceneSummary: string;
  status: CampaignStatus;
  characterSnapshots: Record<string, CharacterSnapshot>;
};

export type Player = {
  id: string;
  name: string;
  createdAt: string;
};

export type Character = {
  id: string;
  playerId: string;
  playerName: string;
  characterName: string;
  characterClass: string;
  level: number;
  /** XP earned toward the next level (resets partially on level up). */
  experience: number;
  stats: StatBlock;
  currentHp: number;
  maxHp: number;
  inventory: InventoryItem[];
  gold: number;
  equipment: CharacterEquipment;
  equipmentBag: EquipmentItem[];
  isDead: boolean;
  campaignId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdventureMessage = {
  speaker: "player" | "dm";
  text: string;
  tone?: "normal" | "error";
};

export type AdventureGenre =
  | "mystery-sorcery"
  | "exploration"
  | "horror-dark-fantasy"
  | "sci-fi"
  | "detective"
  | "post-apocalyptic";

export type ScenarioLength = "short" | "medium" | "long";

export type CampaignMilestone = {
  id: string;
  label: string;
};

export type Campaign = {
  id: string;
  playerId: string;
  name: string;
  scenarioName: string;
  scenarioStarter: string;
  characterIds: string[];
  messages: AdventureMessage[];
  sceneSummary: string;
  status: CampaignStatus;
  checkpoints: CampaignCheckpoint[];
  activeMonsters: CampaignMonster[];
  completionSummary: string;
  completedMilestones: string[];
  turnCount: number;
  objectiveProgress: number;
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
  createdAt: string;
  updatedAt: string;
};

export const STAT_LABELS: { key: keyof StatBlock; label: string }[] = [
  { key: "might", label: "Might" },
  { key: "agility", label: "Agility" },
  { key: "grit", label: "Grit" },
  { key: "wits", label: "Wits" },
  { key: "insight", label: "Insight" },
  { key: "spirit", label: "Spirit" },
];
