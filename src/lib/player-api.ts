import { jsonError } from "./api-helpers";

export function parsePlayerIdFromSearchParams(
  searchParams: URLSearchParams,
): string | null {
  const playerId = searchParams.get("playerId")?.trim();
  return playerId || null;
}

export function parsePlayerIdFromBody(body: unknown): string | null {
  if (!body || typeof body !== "object") {
    return null;
  }

  const playerId = (body as Record<string, unknown>).playerId;
  return typeof playerId === "string" && playerId.trim() ? playerId.trim() : null;
}

export function requirePlayerId(playerId: string | null) {
  if (!playerId) {
    return jsonError("A player profile is required.", 400);
  }

  return null;
}
