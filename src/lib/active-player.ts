import type { Player } from "@/lib/types";

const ACTIVE_PLAYER_STORAGE_KEY = "family-dnd-dm:activePlayerId";

export function readActivePlayerId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const stored = window.localStorage.getItem(ACTIVE_PLAYER_STORAGE_KEY)?.trim();
  return stored || null;
}

export function writeActivePlayerId(playerId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(ACTIVE_PLAYER_STORAGE_KEY, playerId);
}

export function clearActivePlayerId(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(ACTIVE_PLAYER_STORAGE_KEY);
}

export function playerQuery(playerId: string): string {
  return `playerId=${encodeURIComponent(playerId)}`;
}

export function withPlayerQuery(path: string, playerId: string): string {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${playerQuery(playerId)}`;
}

export function findStoredPlayer(
  players: Player[],
  storedPlayerId: string | null,
): Player | null {
  if (!storedPlayerId) {
    return null;
  }

  return players.find((player) => player.id === storedPlayerId) ?? null;
}
