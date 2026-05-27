import { extractJsonBlock, parseJsonRecord, stripModelPreamble } from "./ai-json";
import type { AdventureGenre, CampaignMilestone, ScenarioLength } from "./types";
import { findGenreById } from "./genres";

export type GeneratedStory = {
  title: string;
  hook: string;
  setting: string;
  openingNarration: string;
  objective: string;
  milestones: CampaignMilestone[];
  suggestedLength: ScenarioLength;
  minTurnsBeforeCompletion: number;
  starter: string;
};

const VALID_GENRES: AdventureGenre[] = [
  "mystery-sorcery",
  "exploration",
  "horror-dark-fantasy",
  "sci-fi",
  "detective",
  "post-apocalyptic",
];

const VALID_LENGTHS: ScenarioLength[] = ["short", "medium", "long"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function normalizeMilestones(value: unknown): CampaignMilestone[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const milestones: CampaignMilestone[] = [];

  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }

    const record = entry as Record<string, unknown>;
    const label = typeof record.label === "string" ? record.label.trim() : "";
    if (!label) {
      continue;
    }

    const id =
      typeof record.id === "string" && record.id.trim()
        ? record.id.trim()
        : slugify(label) || `milestone-${milestones.length + 1}`;

    milestones.push({ id, label });
  }

  return milestones.slice(0, 5);
}

function defaultMinTurns(length: ScenarioLength): number {
  switch (length) {
    case "short":
      return 6;
    case "medium":
      return 10;
    case "long":
      return 15;
  }
}

function normalizeSuggestedLength(value: unknown): ScenarioLength {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (VALID_LENGTHS.includes(normalized as ScenarioLength)) {
      return normalized as ScenarioLength;
    }

    for (const length of VALID_LENGTHS) {
      if (normalized.includes(length)) {
        return length;
      }
    }
  }

  return "medium";
}

export function buildStoryGenerationPrompt(input: {
  genre: AdventureGenre;
  playerPrompt?: string;
  heroName?: string;
  strict?: boolean;
  simplified?: boolean;
}): string {
  const genreTile = findGenreById(input.genre);
  const genreName = genreTile?.name ?? input.genre;
  const twistLine = input.playerPrompt?.trim()
    ? `Player-requested twist (weave in safely): ${input.playerPrompt.trim()}`
    : "No extra player twist requested.";

  const heroLine = input.heroName?.trim()
    ? `The hero is named ${input.heroName.trim()}.`
    : "The hero is a new adventurer.";

  const strictLine = input.strict
    ? "\nIMPORTANT: Output one raw JSON object only. No reasoning, no Markdown, no commentary before or after the JSON."
    : "";

  if (input.simplified) {
    return `Design a homebrew ${genreName} adventure for a family game (teens and above).
${heroLine}
${twistLine}

Safety: adventurous, non-graphic, no romance or adult themes. Generic homebrew names only.

Return ONLY one JSON object with keys: title, hook, setting, openingNarration, objective, milestones (array of {id, label}), suggestedLength ("short"|"medium"|"long"), minTurnsBeforeCompletion (number), starter.
Keep openingNarration to 2 short paragraphs. Use exactly 3 milestones.${strictLine}`;
  }

  return `You are designing a unique homebrew fantasy adventure for a local family game (teens and above).

Safety rules:
- Keep the tone atmospheric, adventurous, and referee-friendly.
- No graphic violence, gore, graphic injury, romance, sexual content, bullying, or adult themes.
- Horror, dark fantasy, suspense, danger, and post-apocalyptic elements are allowed when non-graphic.
- Use generic homebrew names only. Do NOT use official IP from Minecraft, Roblox, F1, Harry Potter, Stranger Things, or Dungeons & Dragons.

Genre seed: ${genreName}
${heroLine}
${twistLine}

Create a fresh adventure with a clear objective and 3-4 story milestones the DM can track across play.

Respond ONLY with valid JSON (no Markdown fences, no reasoning text) using this shape:
{
  "title": "Unique adventure title",
  "hook": "One-sentence pitch",
  "setting": "Where and when the story begins",
  "openingNarration": "2-3 short paragraphs ending with a clear first choice for the player",
  "objective": "What the hero must achieve to finish the story",
  "milestones": [
    { "id": "kebab-case-id", "label": "Short milestone label" }
  ],
  "suggestedLength": "short",
  "minTurnsBeforeCompletion": 6,
  "starter": "A first player action sentence that fits the opening scene"
}${strictLine}`;
}

function extractStringField(raw: string, key: string): string {
  const pattern = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, "i");
  const match = raw.match(pattern);
  if (!match?.[1]) {
    return "";
  }
  return match[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\").trim();
}

/** Last-resort field extraction when JSON.parse fails on model output. */
export function extractStoryFieldsFromText(
  rawResponse: string,
): Record<string, unknown> | null {
  const trimmed = stripModelPreamble(rawResponse.trim());
  if (!trimmed.includes('"title"') && !trimmed.includes('"openingNarration"')) {
    return null;
  }

  const title = extractStringField(trimmed, "title");
  const openingNarration = extractStringField(trimmed, "openingNarration");
  const objective = extractStringField(trimmed, "objective");

  if (!title || !openingNarration || !objective) {
    return null;
  }

  return {
    title,
    hook: extractStringField(trimmed, "hook"),
    setting: extractStringField(trimmed, "setting"),
    openingNarration,
    objective,
    starter: extractStringField(trimmed, "starter"),
    suggestedLength: extractStringField(trimmed, "suggestedLength"),
    milestones: normalizeMilestones(parseJsonRecord(trimmed)?.milestones ?? []),
  };
}

export function buildFallbackStory(
  genre: AdventureGenre,
  options: { heroName?: string; playerPrompt?: string } = {},
): GeneratedStory {
  const genreTile = findGenreById(genre);
  const hero = options.heroName?.trim() || "the hero";
  const twist = options.playerPrompt?.trim();
  const genreName = genreTile?.name ?? "Adventure";
  const title = `${genreName}: First Light`;

  return {
    title,
    hook: genreTile?.detail ?? "A new journey begins at the edge of the unknown.",
    setting: `A ${genreName.toLowerCase()} frontier where ${hero} can make the first move.`,
    openingNarration: twist
      ? `${hero} arrives as whispers of "${twist}" spread through the area. The path ahead splits between caution and bold action — what do you do first?`
      : `${hero} stands at the threshold of a ${genreName.toLowerCase()} tale. Signs of danger and discovery mingle in the air. What do you do first: investigate the nearest clue, speak with a local, or press deeper into the unknown?`,
    objective: "Uncover the central mystery and resolve the adventure safely.",
    milestones: [
      { id: "find-first-lead", label: "Find the first story lead" },
      { id: "face-main-challenge", label: "Face the main challenge" },
      { id: "resolve-objective", label: "Resolve the adventure objective" },
    ],
    suggestedLength: "medium",
    minTurnsBeforeCompletion: 10,
    starter: `Start ${title}. ${hero} surveys the scene and chooses the first move.`,
  };
}

function normalizeParsedStoryRecord(
  parsed: Record<string, unknown>,
  genre: AdventureGenre,
): GeneratedStory | null {
  const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
  const hook = typeof parsed.hook === "string" ? parsed.hook.trim() : "";
  const setting = typeof parsed.setting === "string" ? parsed.setting.trim() : "";
  const openingNarration =
    typeof parsed.openingNarration === "string"
      ? parsed.openingNarration.trim()
      : "";
  const objective =
    typeof parsed.objective === "string" ? parsed.objective.trim() : "";
  const starter = typeof parsed.starter === "string" ? parsed.starter.trim() : "";

  if (!title || !openingNarration || !objective) {
    return null;
  }

  const suggestedLength = normalizeSuggestedLength(parsed.suggestedLength);

  const minTurnsRaw = parsed.minTurnsBeforeCompletion;
  const minTurnsBeforeCompletion =
    typeof minTurnsRaw === "number" && Number.isFinite(minTurnsRaw)
      ? Math.max(4, Math.min(20, Math.floor(minTurnsRaw)))
      : defaultMinTurns(suggestedLength);

  const milestones = normalizeMilestones(parsed.milestones);
  const genreTile = findGenreById(genre);

  return {
    title,
    hook: hook || genreTile?.detail || "A new adventure awaits.",
    setting: setting || genreTile?.name || "An unknown realm",
    openingNarration,
    objective,
    milestones:
      milestones.length > 0
        ? milestones
        : [
            { id: "find-first-lead", label: "Find the first story lead" },
            { id: "face-main-challenge", label: "Face the main challenge" },
            { id: "resolve-objective", label: "Resolve the adventure objective" },
          ],
    suggestedLength,
    minTurnsBeforeCompletion,
    starter:
      starter ||
      `Start ${title}. My hero surveys the scene and chooses the first move.`,
  };
}

export function parseStoryGenerationResponse(
  rawResponse: string,
  genre: AdventureGenre,
): { story: GeneratedStory | null; parseFailed: boolean } {
  const trimmed = rawResponse.trim();
  if (!trimmed) {
    return { story: null, parseFailed: true };
  }

  const parsed = parseJsonRecord(stripModelPreamble(trimmed));
  if (parsed) {
    const story = normalizeParsedStoryRecord(parsed, genre);
    if (story) {
      return { story, parseFailed: false };
    }
  }

  const extracted = extractStoryFieldsFromText(trimmed);
  if (extracted) {
    const story = normalizeParsedStoryRecord(extracted, genre);
    if (story) {
      return { story, parseFailed: true };
    }
  }

  return { story: null, parseFailed: true };
}

export function isAdventureGenre(value: unknown): value is AdventureGenre {
  return typeof value === "string" && VALID_GENRES.includes(value as AdventureGenre);
}

export { extractJsonBlock, stripModelPreamble };
