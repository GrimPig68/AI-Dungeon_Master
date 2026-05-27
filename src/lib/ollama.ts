const DEFAULT_BASE_URL = "http://localhost:11434";
export const DEFAULT_OLLAMA_MODEL = "qwen3:8b";
const DEFAULT_KEEP_ALIVE = "30m";
const DEFAULT_REQUEST_TIMEOUT_MS = 300_000;
const DEFAULT_STORY_NUM_PREDICT = 4096;

export const OLLAMA_UNAVAILABLE_MESSAGE =
  "I could not reach Ollama. Please make sure Ollama is running, then try again.";

export type OllamaGenerateOptions = {
  temperature?: number;
  top_p?: number;
  num_ctx?: number;
  num_predict?: number;
  num_gpu?: number;
};

export type OllamaGenerateRequest = {
  model: string;
  prompt: string;
  stream: false;
  think?: boolean;
  keep_alive?: string;
  options?: OllamaGenerateOptions;
};

export type OllamaGenerateResponse = {
  response?: unknown;
  thinking?: unknown;
  done_reason?: unknown;
};

export type OllamaGenerateOverrides = {
  numPredict?: number;
  think?: boolean;
};

function parsePositiveInt(value: string | undefined): number | undefined {
  if (!value?.trim()) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseOptionalFloat(value: string | undefined): number | undefined {
  if (!value?.trim()) {
    return undefined;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function isThinkingModel(model: string): boolean {
  return /qwen3|deepseek-r1|gpt-oss/i.test(model);
}

export function getOllamaBaseUrl(): string {
  return (process.env.OLLAMA_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
}

export function getOllamaGenerateUrl(): string {
  return `${getOllamaBaseUrl()}/api/generate`;
}

export function getOllamaModel(): string {
  return process.env.OLLAMA_MODEL ?? DEFAULT_OLLAMA_MODEL;
}

export function getOllamaRequestTimeoutMs(): number {
  return parsePositiveInt(process.env.OLLAMA_REQUEST_TIMEOUT_MS) ?? DEFAULT_REQUEST_TIMEOUT_MS;
}

/** Build Ollama /api/generate options from optional env vars. */
export function buildOllamaRuntimeOptions(
  overrides: OllamaGenerateOverrides = {},
): OllamaGenerateOptions | undefined {
  const options: OllamaGenerateOptions = {};
  const temperature = parseOptionalFloat(process.env.OLLAMA_TEMPERATURE);
  const topP = parseOptionalFloat(process.env.OLLAMA_TOP_P);
  const numCtx = parsePositiveInt(process.env.OLLAMA_NUM_CTX);
  const numPredict = overrides.numPredict ?? parsePositiveInt(process.env.OLLAMA_NUM_PREDICT);
  const numGpu = parsePositiveInt(process.env.OLLAMA_NUM_GPU);

  if (temperature !== undefined) {
    options.temperature = temperature;
  }
  if (topP !== undefined) {
    options.top_p = topP;
  }
  if (numCtx !== undefined) {
    options.num_ctx = numCtx;
  }
  if (numPredict !== undefined) {
    options.num_predict = numPredict;
  }
  if (numGpu !== undefined) {
    options.num_gpu = numGpu;
  }

  return Object.keys(options).length > 0 ? options : undefined;
}

function getKeepAlive(): string | undefined {
  const value = process.env.OLLAMA_KEEP_ALIVE;
  if (value === undefined) {
    return DEFAULT_KEEP_ALIVE;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed === "0" || trimmed === "false") {
    return undefined;
  }
  return trimmed;
}

/** Append /no_think for Qwen3-style models when OLLAMA_NO_THINK is enabled. */
export function finalizeOllamaPrompt(prompt: string): string {
  const flag = process.env.OLLAMA_NO_THINK?.trim().toLowerCase();
  if (flag !== "1" && flag !== "true" && flag !== "yes") {
    return prompt;
  }
  if (prompt.includes("/no_think")) {
    return prompt;
  }
  return `${prompt.trimEnd()}\n/no_think`;
}

export function buildOllamaGenerateRequest(
  prompt: string,
  overrides: OllamaGenerateOverrides = {},
): OllamaGenerateRequest {
  const model = getOllamaModel();
  const request: OllamaGenerateRequest = {
    model,
    prompt: finalizeOllamaPrompt(prompt),
    stream: false,
  };

  if (isThinkingModel(model) && overrides.think !== true) {
    request.think = false;
  }

  const keepAlive = getKeepAlive();
  if (keepAlive) {
    request.keep_alive = keepAlive;
  }

  const options = buildOllamaRuntimeOptions(overrides);
  if (options) {
    request.options = options;
  }

  return request;
}

export async function ollamaGenerate(
  prompt: string,
  overrides: OllamaGenerateOverrides = {},
): Promise<OllamaGenerateResponse> {
  const controller = new AbortController();
  const timeoutMs = getOllamaRequestTimeoutMs();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(getOllamaGenerateUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildOllamaGenerateRequest(prompt, overrides)),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama responded with ${response.status}`);
    }

    return (await response.json()) as OllamaGenerateResponse;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getStoryGenerationNumPredict(): number {
  return parsePositiveInt(process.env.OLLAMA_STORY_NUM_PREDICT) ?? DEFAULT_STORY_NUM_PREDICT;
}

export async function ollamaGenerateStory(
  prompt: string,
  overrides: OllamaGenerateOverrides = {},
): Promise<OllamaGenerateResponse> {
  return ollamaGenerate(prompt, {
    numPredict: overrides.numPredict ?? getStoryGenerationNumPredict(),
    think: overrides.think ?? false,
  });
}

/** Prefer `response`; fall back to `thinking` when models split output across fields. */
export function readOllamaText(data: OllamaGenerateResponse): string {
  const response = typeof data.response === "string" ? data.response.trim() : "";
  if (response) {
    return response;
  }

  const thinking = typeof data.thinking === "string" ? data.thinking.trim() : "";
  return thinking;
}
