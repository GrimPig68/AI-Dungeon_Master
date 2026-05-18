import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./page";

describe("Home", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows starter scenario flavor on the home page", () => {
    render(<Home />);

    expect(
      screen.getByAltText(/young adventurers gathered around a glowing map/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Moonberry Lantern")).toBeInTheDocument();
    expect(screen.getByText("Blocky Crystal Caves")).toBeInTheDocument();
    expect(screen.getByText("Portal Plaza Panic")).toBeInTheDocument();
    expect(screen.getByText("Dragonfire Grand Prix")).toBeInTheDocument();
    expect(screen.getByText("Wandwood Academy")).toBeInTheDocument();
    expect(screen.getByText("The Upside Under Mystery")).toBeInTheDocument();
    expect(
      screen.getByAltText(/glowing moonberry lantern in a cozy forest/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/sparkling blocky crystal cave adventure/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/bright portal plaza obstacle adventure/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/magical dragonfire grand prix raceway/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/enchanted wandwood academy mystery/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/gentle upside under neighborhood mystery/i),
    ).toBeInTheDocument();
  });

  it("uses a selected scenario as the next action starter", () => {
    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /start moonberry lantern/i }),
    );

    expect(screen.getByLabelText(/next action/i)).toHaveValue(
      "Start Moonberry Lantern. My hero follows the warm glow of a moonberry lantern into the cozy woods.",
    );
  });

  it("lets a kid submit actions from a composer below the adventure log", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ response: "The lantern giggles and lights the path." }),
      ),
    );

    render(<Home />);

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
    expect(screen.getByText("I ask the lantern for help.")).toBeInTheDocument();
    expect(actionBox).toHaveValue("");
    expect(fetch).toHaveBeenCalledWith(
      "/api/dm",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "I ask the lantern for help." }),
      }),
    );
  });

  it("shows a friendly message when the API returns an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          {
            error:
              "I could not reach Ollama. Please make sure Ollama is running, then try again.",
          },
          { status: 503 },
        ),
      ),
    );

    render(<Home />);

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
});
