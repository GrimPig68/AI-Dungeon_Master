import {
  buildFallbackStory,
  buildStoryGenerationPrompt,
  isAdventureGenre,
  parseStoryGenerationResponse,
} from "@/lib/story-generation";
import { summarizeModelResponse } from "@/lib/ai-json";
import {
  OLLAMA_UNAVAILABLE_MESSAGE,
  ollamaGenerateStory,
  readOllamaText,
} from "@/lib/ollama";

type StoryGenerateBody = {
  genre?: unknown;
  playerPrompt?: unknown;
  heroName?: unknown;
};

type StoryAttemptMode = "default" | "strict" | "simplified";

function jsonError(error: string, status: number, errorCode?: string) {
  return Response.json({ error, ...(errorCode ? { errorCode } : {}) }, { status });
}

async function generateStoryFromOllama(
  genre: Parameters<typeof parseStoryGenerationResponse>[1],
  playerPrompt: string,
  heroName: string,
  mode: StoryAttemptMode,
) {
  const prompt = buildStoryGenerationPrompt({
    genre,
    playerPrompt: playerPrompt || undefined,
    heroName: heroName || undefined,
    strict: mode === "strict" || mode === "simplified",
    simplified: mode === "simplified",
  });
  const data = await ollamaGenerateStory(prompt, {
    numPredict: mode === "simplified" ? 2048 : undefined,
  });
  const rawResponse = readOllamaText(data);
  const parsed = parseStoryGenerationResponse(rawResponse, genre);

  return { rawResponse, parsed, doneReason: data.done_reason };
}

export async function POST(request: Request) {
  let body: StoryGenerateBody;

  try {
    body = (await request.json()) as StoryGenerateBody;
  } catch {
    return jsonError("Please send story generation details as JSON.", 400);
  }

  if (!isAdventureGenre(body.genre)) {
    return jsonError("Please choose a valid adventure genre.", 400);
  }

  const playerPrompt =
    typeof body.playerPrompt === "string" ? body.playerPrompt.trim() : "";
  const heroName = typeof body.heroName === "string" ? body.heroName.trim() : "";

  try {
    const attempts: StoryAttemptMode[] = ["default", "strict", "simplified"];
    let lastRawResponse = "";
    let lastDoneReason: unknown;

    for (const mode of attempts) {
      const { rawResponse, parsed, doneReason } = await generateStoryFromOllama(
        body.genre,
        playerPrompt,
        heroName,
        mode,
      );
      lastRawResponse = rawResponse;
      lastDoneReason = doneReason;

      if (parsed.story) {
        if (parsed.parseFailed) {
          console.warn(
            `[story/generate] Recovered ${mode} attempt from malformed JSON:`,
            summarizeModelResponse(rawResponse),
          );
        }

        return Response.json({
          story: parsed.story,
          parseFailed: parsed.parseFailed,
          fallbackUsed: false,
        });
      }

      console.warn(
        `[story/generate] ${mode} attempt failed to parse (done_reason=${String(doneReason ?? "unknown")}):`,
        summarizeModelResponse(rawResponse),
      );
    }

    console.warn(
      "[story/generate] All AI attempts failed; using template fallback.",
      summarizeModelResponse(lastRawResponse),
      `done_reason=${String(lastDoneReason ?? "unknown")}`,
    );

    return Response.json({
      story: buildFallbackStory(body.genre, { heroName, playerPrompt }),
      parseFailed: true,
      fallbackUsed: true,
    });
  } catch (error) {
    console.error("[story/generate] Ollama request failed:", error);
    return jsonError(OLLAMA_UNAVAILABLE_MESSAGE, 503, "ollama_unreachable");
  }
}
