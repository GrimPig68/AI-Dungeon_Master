/** Strip Qwen-style reasoning blocks and common model preambles before JSON extraction. */
export function stripModelPreamble(text: string): string {
  return text
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, "")
    .replace(/<|end_of_thought|>\n?/gi, "")
    .trim();
}

function extractBalancedJsonObject(text: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, index + 1);
      }
    }
  }

  return null;
}

function stripTrailingCommas(jsonText: string): string {
  return jsonText.replace(/,\s*([}\]])/g, "$1");
}

/** Fix common model typos that break JSON.parse (e.g. `{ ""id": ... }`). */
export function repairModelJson(jsonText: string): string {
  return jsonText
    .replace(/\{\s*""(\w+)"/g, '{"$1"')
    .replace(/,\s*\{\s*""(\w+)"/g, ', {"$1"')
    .replace(/"(\w+)""\s*:/g, '"$1":')
    .replace(/:\s*""([^"]+)""/g, ': "$1"');
}

function scoreJsonCandidate(variant: string): number {
  try {
    const parsed = JSON.parse(stripTrailingCommas(variant));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return -1;
    }

    const record = parsed as Record<string, unknown>;
    let score = variant.length;
    if ("title" in record) {
      score += 1000;
    }
    if ("openingNarration" in record) {
      score += 500;
    }
    if ("narration" in record) {
      score += 500;
    }
    if ("objective" in record) {
      score += 200;
    }
    if ("milestones" in record) {
      score += 100;
    }
    return score;
  } catch {
    return -1;
  }
}

/** Extract the most likely JSON object from model text using several strategies. */
export function extractJsonBlock(text: string): string | null {
  const cleaned = stripModelPreamble(text.trim());
  if (!cleaned) {
    return null;
  }

  const candidates: string[] = [];

  const fencedMatches = cleaned.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi);
  for (const match of fencedMatches) {
    if (match[1]?.trim()) {
      candidates.push(match[1].trim());
    }
  }

  for (let index = 0; index < cleaned.length; index += 1) {
    if (cleaned[index] !== "{") {
      continue;
    }

    const block = extractBalancedJsonObject(cleaned, index);
    if (block) {
      candidates.push(block);
    }
  }

  let bestVariant: string | null = null;
  let bestScore = -1;

  for (const candidate of candidates) {
    for (const variant of [candidate, repairModelJson(candidate)]) {
      const score = scoreJsonCandidate(variant);
      if (score > bestScore) {
        bestScore = score;
        bestVariant = variant;
      }
    }
  }

  if (bestVariant) {
    return bestVariant;
  }

  return candidates.at(-1) ?? null;
}

function tryParseJsonRecord(text: string): Record<string, unknown> | null {
  for (const variant of [text, repairModelJson(text)]) {
    try {
      const parsed = JSON.parse(stripTrailingCommas(variant));
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      // Try the repaired variant next.
    }
  }

  return null;
}

export function parseJsonRecord(rawResponse: string): Record<string, unknown> | null {
  const cleaned = stripModelPreamble(rawResponse.trim());
  if (!cleaned) {
    return null;
  }

  const direct = tryParseJsonRecord(cleaned);
  if (direct) {
    return direct;
  }

  const jsonText = extractJsonBlock(rawResponse);
  if (!jsonText) {
    return null;
  }

  return tryParseJsonRecord(jsonText);
}

export function summarizeModelResponse(rawResponse: string, maxLength = 240): string {
  const compact = rawResponse.replace(/\s+/g, " ").trim();
  if (!compact) {
    return "(empty response)";
  }
  if (compact.length <= maxLength) {
    return compact;
  }
  return `${compact.slice(0, maxLength)}…`;
}
