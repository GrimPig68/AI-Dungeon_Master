import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./page";

describe("Home", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lets a kid submit an action and shows the DM response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ response: "The lantern giggles and lights the path." }),
      ),
    );

    render(<Home />);

    fireEvent.change(screen.getByLabelText(/player action/i), {
      target: { value: "I ask the lantern for help." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(
        screen.getByText("The lantern giggles and lights the path."),
      ).toBeInTheDocument();
    });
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

    fireEvent.change(screen.getByLabelText(/player action/i), {
      target: { value: "I open the sparkly door." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(screen.getByText(/Please make sure Ollama is running/i)).toBeInTheDocument();
    });
  });
});
