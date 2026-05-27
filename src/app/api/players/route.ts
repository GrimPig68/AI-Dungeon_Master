import { jsonError, jsonOk } from "@/lib/api-helpers";
import { createPlayer, listPlayers } from "@/lib/players-store";

type PlayerBody = {
  name?: unknown;
};

export async function GET() {
  const players = await listPlayers();
  return jsonOk({ players });
}

export async function POST(request: Request) {
  let body: PlayerBody;

  try {
    body = (await request.json()) as PlayerBody;
  } catch {
    return jsonError("Please send player details as JSON.", 400);
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return jsonError("Player name is required.", 400);
  }

  try {
    const player = await createPlayer(name);
    return jsonOk({ player }, 201);
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Could not create player.",
      400,
    );
  }
}
