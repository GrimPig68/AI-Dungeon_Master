import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildOllamaGenerateRequest,
  buildOllamaRuntimeOptions,
  finalizeOllamaPrompt,
  getOllamaGenerateUrl,
  ollamaGenerate,
  readOllamaText,
} from "./ollama";

describe("ollama client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds a generate request with default keep_alive", () => {
    const body = buildOllamaGenerateRequest("Tell a short tale.");

    expect(body).toMatchObject({
      model: "qwen3:8b",
      prompt: "Tell a short tale.",
      stream: false,
      keep_alive: "30m",
      think: false,
    });
    expect(body.options).toBeUndefined();
  });

  it("maps runtime option env vars", () => {
    vi.stubEnv("OLLAMA_NUM_CTX", "4096");
    vi.stubEnv("OLLAMA_NUM_PREDICT", "768");
    vi.stubEnv("OLLAMA_TEMPERATURE", "0.6");

    expect(buildOllamaRuntimeOptions()).toEqual({
      num_ctx: 4096,
      num_predict: 768,
      temperature: 0.6,
    });

    const body = buildOllamaGenerateRequest("Prompt");
    expect(body.options).toEqual({
      num_ctx: 4096,
      num_predict: 768,
      temperature: 0.6,
    });
  });

  it("can disable keep_alive and append /no_think", () => {
    vi.stubEnv("OLLAMA_KEEP_ALIVE", "0");
    vi.stubEnv("OLLAMA_NO_THINK", "true");

    const body = buildOllamaGenerateRequest("Prompt");
    expect(body.keep_alive).toBeUndefined();
    expect(body.prompt).toBe("Prompt\n/no_think");
    expect(finalizeOllamaPrompt("already\n/no_think")).toBe("already\n/no_think");
  });

  it("uses OLLAMA_BASE_URL for the generate endpoint", () => {
    vi.stubEnv("OLLAMA_BASE_URL", "http://192.168.1.10:11434/");
    expect(getOllamaGenerateUrl()).toBe("http://192.168.1.10:11434/api/generate");
  });

  it("uses a higher num_predict default for story generation", () => {
    const body = buildOllamaGenerateRequest("Outline an adventure.", {
      numPredict: 4096,
      think: false,
    });

    expect(body.think).toBe(false);
    expect(body.options?.num_predict).toBe(4096);
  });

  it("reads response text and falls back to thinking output", () => {
    expect(readOllamaText({ response: " hello " })).toBe("hello");
    expect(readOllamaText({ thinking: " backup " })).toBe("backup");
    expect(readOllamaText({})).toBe("");
  });

  it("calls Ollama generate with the built body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ response: "Once upon a time." }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("OLLAMA_REQUEST_TIMEOUT_MS", "60000");

    await expect(ollamaGenerate("Hello")).resolves.toEqual({
      response: "Once upon a time.",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:11434/api/generate",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.keep_alive).toBe("30m");
  });
});
