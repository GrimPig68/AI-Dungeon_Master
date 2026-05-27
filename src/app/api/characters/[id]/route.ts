import { jsonError, jsonOk } from "@/lib/api-helpers";
import {
  parsePlayerIdFromBody,
  parsePlayerIdFromSearchParams,
  requirePlayerId,
} from "@/lib/player-api";
import {
  awardExperience,
  buyCharacterShopItem,
  deleteCharacter,
  enhanceCharacterEquipment,
  equipCharacterItem,
  getCharacter,
  levelUpCharacter,
  restoreCharacterSnapshot,
  sellCharacterBagItem,
  unequipCharacterItem,
  updateCharacter,
} from "@/lib/characters-store";
import { normalizeGold } from "@/lib/economy";
import {
  normalizeCharacterEquipment,
  normalizeEquipmentBag,
  normalizeEquipmentItem,
} from "@/lib/equipment";
import type { EquipmentSlot, InventoryItem } from "@/lib/types";
import { STAT_LABELS, type StatBlock } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type PatchBody = {
  playerId?: unknown;
  levelUp?: {
    statKey?: unknown;
  };
  addExperience?: unknown;
  restoreSnapshot?: {
    level?: unknown;
    experience?: unknown;
    stats?: unknown;
    currentHp?: unknown;
    maxHp?: unknown;
    inventory?: unknown;
    gold?: unknown;
    equipment?: unknown;
    equipmentBag?: unknown;
    isDead?: unknown;
  };
  currentHp?: unknown;
  maxHp?: unknown;
  inventory?: unknown;
  gold?: unknown;
  equipment?: unknown;
  equipmentBag?: unknown;
  isDead?: unknown;
  applyDamage?: unknown;
  applyHealing?: unknown;
  equipItem?: { itemId?: unknown };
  unequipItem?: { slot?: unknown };
  buyShopItem?: { item?: unknown };
  sellBagItem?: { itemId?: unknown };
  enhanceEquipment?: { slot?: unknown };
};

function isStatKey(value: unknown): value is keyof StatBlock {
  return STAT_LABELS.some((stat) => stat.key === value);
}

function isEquipmentSlot(value: unknown): value is EquipmentSlot {
  return (
    value === "weapon" ||
    value === "armor" ||
    value === "boots" ||
    value === "accessory" ||
    value === "offhand"
  );
}

function parseExperienceAmount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  const amount = Math.floor(value);
  if (amount <= 0) {
    return null;
  }

  return amount;
}

function parseInventory(value: unknown): InventoryItem[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  return value as InventoryItem[];
}

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const playerId = parsePlayerIdFromSearchParams(searchParams);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const character = await getCharacter(id, playerId!);

  if (!character) {
    return jsonError("Character not found.", 404);
  }

  return jsonOk({ character });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  let body: PatchBody;

  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return jsonError("Please send character updates as JSON.", 400);
  }

  const playerId = parsePlayerIdFromBody(body);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const experienceAmount = parseExperienceAmount(body.addExperience);
  if (experienceAmount !== null) {
    const updated = await awardExperience(id, experienceAmount, playerId!);
    if (!updated) {
      return jsonError("Character not found.", 404);
    }

    return jsonOk({ character: updated });
  }

  if (body.equipItem && typeof body.equipItem.itemId === "string") {
    const result = await equipCharacterItem(id, body.equipItem.itemId.trim(), playerId!);
    if (!result.character) {
      return jsonError(result.error ?? "Character not found.", 404);
    }
    if (result.error) {
      return jsonError(result.error, 400);
    }
    return jsonOk({ character: result.character });
  }

  if (body.unequipItem && isEquipmentSlot(body.unequipItem.slot)) {
    const result = await unequipCharacterItem(id, body.unequipItem.slot, playerId!);
    if (!result.character) {
      return jsonError(result.error ?? "Character not found.", 404);
    }
    if (result.error) {
      return jsonError(result.error, 400);
    }
    return jsonOk({ character: result.character });
  }

  if (body.buyShopItem && body.buyShopItem.item) {
    const catalogItem = normalizeEquipmentItem(body.buyShopItem.item);
    if (!catalogItem) {
      return jsonError("Invalid shop item.", 400);
    }
    const result = await buyCharacterShopItem(id, catalogItem, playerId!);
    if (!result.character) {
      return jsonError(result.error ?? "Character not found.", 404);
    }
    if (result.error) {
      return jsonError(result.error, 400);
    }
    return jsonOk({ character: result.character });
  }

  if (body.sellBagItem && typeof body.sellBagItem.itemId === "string") {
    const result = await sellCharacterBagItem(id, body.sellBagItem.itemId.trim(), playerId!);
    if (!result.character) {
      return jsonError(result.error ?? "Character not found.", 404);
    }
    if (result.error) {
      return jsonError(result.error, 400);
    }
    return jsonOk({ character: result.character, goldEarned: result.goldEarned });
  }

  if (body.enhanceEquipment && isEquipmentSlot(body.enhanceEquipment.slot)) {
    const result = await enhanceCharacterEquipment(id, body.enhanceEquipment.slot, playerId!);
    if (!result.character) {
      return jsonError(result.error ?? "Character not found.", 404);
    }
    if (result.error) {
      return jsonError(result.error, 400);
    }
    return jsonOk({ character: result.character, cost: result.cost });
  }

  if (body.restoreSnapshot && typeof body.restoreSnapshot === "object") {
    const snapshot = body.restoreSnapshot;
    const character = await getCharacter(id, playerId!);
    if (!character) {
      return jsonError("Character not found.", 404);
    }

    const updated = await restoreCharacterSnapshot(
      id,
      {
        level:
          typeof snapshot.level === "number"
            ? Math.max(1, Math.floor(snapshot.level))
            : character.level,
        experience:
          typeof snapshot.experience === "number"
            ? Math.max(0, Math.floor(snapshot.experience))
            : character.experience,
        stats: (snapshot.stats as StatBlock) ?? character.stats,
        currentHp:
          typeof snapshot.currentHp === "number"
            ? Math.max(0, Math.floor(snapshot.currentHp))
            : character.currentHp,
        maxHp:
          typeof snapshot.maxHp === "number"
            ? Math.max(1, Math.floor(snapshot.maxHp))
            : character.maxHp,
        inventory: parseInventory(snapshot.inventory) ?? character.inventory,
        gold:
          typeof snapshot.gold === "number"
            ? normalizeGold(snapshot.gold)
            : character.gold,
        equipment:
          snapshot.equipment !== undefined
            ? normalizeCharacterEquipment(snapshot.equipment)
            : character.equipment,
        equipmentBag:
          snapshot.equipmentBag !== undefined
            ? normalizeEquipmentBag(snapshot.equipmentBag)
            : character.equipmentBag,
        isDead: snapshot.isDead === true,
      },
      playerId!,
    );

    if (!updated) {
      return jsonError("Character not found.", 404);
    }

    return jsonOk({ character: updated });
  }

  const inventory = parseInventory(body.inventory);
  const hasCharacterPatch =
    typeof body.currentHp === "number" ||
    typeof body.maxHp === "number" ||
    inventory !== null ||
    typeof body.gold === "number" ||
    body.equipment !== undefined ||
    body.equipmentBag !== undefined ||
    typeof body.isDead === "boolean" ||
    typeof body.applyDamage === "number" ||
    typeof body.applyHealing === "number";

  if (hasCharacterPatch) {
    const character = await getCharacter(id, playerId!);
    if (!character) {
      return jsonError("Character not found.", 404);
    }

    let currentHp = character.currentHp;
    if (typeof body.applyDamage === "number" && Number.isFinite(body.applyDamage)) {
      currentHp = Math.max(0, currentHp - Math.floor(body.applyDamage));
    }
    if (typeof body.applyHealing === "number" && Number.isFinite(body.applyHealing)) {
      currentHp = Math.min(
        character.maxHp,
        currentHp + Math.floor(body.applyHealing),
      );
    }
    if (typeof body.currentHp === "number") {
      currentHp = Math.floor(body.currentHp);
    }

    const updated = await updateCharacter(id, {
      currentHp,
      maxHp:
        typeof body.maxHp === "number" ? Math.floor(body.maxHp) : character.maxHp,
      inventory: inventory ?? character.inventory,
      gold: typeof body.gold === "number" ? normalizeGold(body.gold) : character.gold,
      equipment:
        body.equipment !== undefined
          ? normalizeCharacterEquipment(body.equipment)
          : character.equipment,
      equipmentBag:
        body.equipmentBag !== undefined
          ? normalizeEquipmentBag(body.equipmentBag)
          : character.equipmentBag,
      isDead:
        typeof body.isDead === "boolean"
          ? body.isDead
          : currentHp <= 0,
    }, playerId!);

    if (!updated) {
      return jsonError("Character not found.", 404);
    }

    return jsonOk({ character: updated });
  }

  const statKey = body.levelUp?.statKey;
  if (!isStatKey(statKey)) {
    return jsonError("Choose a valid stat to raise on level up.", 400);
  }

  const updated = await levelUpCharacter(id, statKey, { playerId: playerId! });
  if (!updated) {
    return jsonError(
      "Could not level up this hero. Earn enough XP, pick a valid stat, and try again.",
      400,
    );
  }

  return jsonOk({ character: updated });
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const playerId = parsePlayerIdFromSearchParams(searchParams);
  const playerError = requirePlayerId(playerId);
  if (playerError) {
    return playerError;
  }

  const deleted = await deleteCharacter(id, playerId!);

  if (!deleted) {
    return jsonError("Character not found.", 404);
  }

  return jsonOk({ ok: true });
}
