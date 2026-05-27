import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppFetchMock, mockPlayer } from "@/test/mock-fetch";
import Home from "./page";

describe("Home", () => {
  beforeEach(() => {
    window.localStorage.setItem("family-dnd-dm:activePlayerId", mockPlayer.id);
    vi.stubGlobal("fetch", createAppFetchMock());
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  async function renderHome() {
    render(<Home />);
    await waitFor(() => {
      expect(screen.queryByText(/loading player profiles/i)).not.toBeInTheDocument();
    });
  }

  async function generateDetectiveAdventure() {
    fireEvent.click(screen.getByRole("button", { name: /choose detective/i }));
    fireEvent.click(screen.getByRole("button", { name: /generate adventure/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /adventure log/i })).toBeInTheDocument();
    });
  }

  it("starts on a focused genre chooser landing page", async () => {
    await renderHome();

    expect(
      screen.getByAltText(/adventurers gathered around a luminous strategy table/i),
    ).toBeInTheDocument();
    expect(screen.getByText("The Adventure Table")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /choose your adventure/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /choose a genre/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose mystery & sorcery/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose exploration/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose horror & dark fantasy/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose sci-fi & space fantasy/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose detective/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose post-apocalyptic/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/optional twist/i)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /classic adventures/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/next action/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /adventure log/i })).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /main navigation/i })).toBeInTheDocument();
  });

  it("generates a unique adventure after genre selection", async () => {
    await renderHome();

    await generateDetectiveAdventure();

    expect(
      screen.getByText(/lighthouse repeats three slow flashes/i),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { name: /lantern signal case/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /choose detective/i })).not.toBeInTheDocument();
  });

  it("activates a genre card with the Enter key", async () => {
    await renderHome();

    const card = screen.getByRole("button", { name: /choose exploration/i });
    card.focus();
    fireEvent.keyDown(card, { key: "Enter" });

    expect(screen.getByRole("button", { name: /generate adventure/i })).toBeEnabled();
  });

  it("lets a player keep playing from the generated adventure composer", async () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(window.HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        dmResponse: "The lantern giggles and lights the path.",
      }),
    );

    await renderHome();
    await generateDetectiveAdventure();

    const actionBox = screen.getByLabelText(/next action/i);
    fireEvent.change(actionBox, {
      target: { value: "I ask the lantern for help." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(
        screen.getByText("The lantern giggles and lights the path."),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/I ask the lantern for help\./i)).toBeInTheDocument();
    expect(actionBox).toHaveValue("");
    await waitFor(() => {
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      });
    });
    expect(fetch).toHaveBeenCalledWith(
      "/api/dm",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("lets players go back and choose a different genre", async () => {
    await renderHome();
    await generateDetectiveAdventure();

    fireEvent.click(screen.getByRole("button", { name: /change adventure/i }));

    expect(screen.getByRole("heading", { name: /choose a genre/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /choose mystery & sorcery/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/next action/i)).not.toBeInTheDocument();
  });

  it("shows a friendly message when the API returns an error", async () => {
    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        dmError: {
          error:
            "I could not reach Ollama. Please make sure Ollama is running, then try again.",
          status: 503,
        },
      }),
    );

    await renderHome();
    await generateDetectiveAdventure();

    fireEvent.change(screen.getByLabelText(/next action/i), {
      target: { value: "I open the sparkly door." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Please make sure Ollama is running/i),
      ).toBeInTheDocument();
    });
  });

  it("opens the character workshop from navigation", async () => {
    await renderHome();

    fireEvent.click(screen.getByRole("button", { name: /^characters$/i }));

    expect(screen.getByRole("heading", { name: /create a hero/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /roll all stats/i })).toBeInTheDocument();
    expect(
      screen.getByText(/save a hero here first, then pick a genre/i),
    ).toBeInTheDocument();
  });

  it("auto-links a saved hero when generating a new adventure", async () => {
    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        seedCharacters: [
          {
            id: "hero_rook",
            characterName: "Rook",
            characterClass: "warrior",
            campaignId: null,
          },
        ],
      }),
    );

    await renderHome();

    fireEvent.click(screen.getByRole("button", { name: /choose detective/i }));
    fireEvent.click(screen.getByRole("button", { name: /generate adventure/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /adventure log/i })).toBeInTheDocument();
    });

    const heroSelect = screen.getByLabelText(/playing as/i);
    expect(heroSelect).toHaveValue("hero_rook");
    expect(
      screen.queryByRole("button", { name: /create hero for campaign/i }),
    ).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      "/api/campaigns",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("hero_rook"),
      }),
    );
  });

  it("blocks generating a new adventure when the player has no saved heroes", async () => {
    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        seedCharacters: [],
      }),
    );

    await renderHome();

    fireEvent.click(screen.getByRole("button", { name: /choose detective/i }));

    expect(
      screen.getByText(/create a hero before starting a new adventure/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /go to characters/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate adventure/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /generate adventure/i }));

    expect(fetch).not.toHaveBeenCalledWith(
      "/api/story/generate",
      expect.anything(),
    );
    expect(screen.queryByRole("heading", { name: /adventure log/i })).not.toBeInTheDocument();
  });

  it("prompts the player to roll before sending a combat action", async () => {
    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        dmResponse: "The guard stumbles back.",
      }),
    );

    await renderHome();
    await generateDetectiveAdventure();

    fireEvent.change(screen.getByLabelText(/next action/i), {
      target: { value: "I attack the guard blocking the path." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(screen.getByText(/action roll needed/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/target difficulty \(dc\) 12/i)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith("/api/dm", expect.anything());

    fireEvent.click(screen.getByRole("button", { name: /roll for action/i }));

    await waitFor(() => {
      expect(screen.getByText(/table roll:/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /send to dm/i })).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      "/api/dm",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("shows end game modal when campaign completes", async () => {
    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        seedCharacters: [
          {
            id: "hero_mira",
            characterName: "Mira",
            characterClass: "warrior",
          },
        ],
        dmGameEffects: {
          narration: "The final seal breaks and the archive falls silent in victory.",
          campaignComplete: true,
          completionReason: "The rune mystery is solved.",
          milestoneReached: "seal-archive-gates",
          objectiveProgress: 100,
        },
      }),
    );

    await renderHome();
    await generateDetectiveAdventure();

    const heroSelect = screen.getByLabelText(/playing as/i);
    fireEvent.change(heroSelect!, {
      target: { value: "hero_mira" },
    });

    await waitFor(() => {
      expect(heroSelect).toHaveValue("hero_mira");
    });

    fireEvent.change(screen.getByLabelText(/next action/i), {
      target: { value: "I seal the final rune gate." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(
        screen.getByText("The final seal breaks and the archive falls silent in victory."),
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText(/adventure complete/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/the rune mystery is solved/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/next action/i)).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /start new campaign/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /choose a genre/i })).toBeInTheDocument();
    });
    expect(screen.queryByText(/adventure complete/i)).not.toBeInTheDocument();
  });

  it("scrolls to the latest log entry when resuming a saved campaign", async () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(window.HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

    vi.stubGlobal(
      "fetch",
      createAppFetchMock({
        campaigns: [
          {
            id: "camp_resume",
            playerId: mockPlayer.id,
            name: "Moonshiver run",
            scenarioName: "Moonshiver Manor",
            scenarioStarter:
              "Start Moonshiver Manor. My hero raises the lantern and crosses the rain-dark porch.",
            characterIds: [],
            messages: [
              { speaker: "dm", text: "Opening scene." },
              { speaker: "player", text: "I listen at the door." },
              { speaker: "dm", text: "Something knocks back from inside." },
            ],
            sceneSummary: "I listen at the door.",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
      }),
    );

    await renderHome();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /moonshiver run/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /moonshiver run/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Something knocks back from inside."),
      ).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      });
    });
  });
});
