import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./page";

describe("Home", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts on a focused adventure chooser landing page", () => {
    render(<Home />);

    expect(
      screen.getByAltText(/young adventurers gathered around a glowing map/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "The Adventure Table" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /choose an adventure/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start runeveil sorcery mystery/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start suntrail explorer isles/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start moonshiver manor/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start starlit comet harbor/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start clockwork clue club/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start ashgate zombie district/i })).toBeInTheDocument();
    expect(screen.queryByText(/lanternlight shadow hollow/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/afterglow garden rangers/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/afterglow zombie gardens/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/moonberry lantern/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/blocky crystal caves/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/portal plaza panic/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/dragonfire grand prix/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/wandwood academy/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/glowbelow garden mystery/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/the upside under mystery/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Safe")).not.toBeInTheDocument();
    expect(screen.queryByText("Silly")).not.toBeInTheDocument();
    expect(screen.queryByText("Heroic")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/next action/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /adventure log/i })).not.toBeInTheDocument();
    expect(
      screen.getByAltText(/mystery and sorcery rune archive/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/sunny explorer islands adventure/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/kid-safe moonshiver manor horror fantasy/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/space fantasy comet harbor/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/clockwork detective clue club/i),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/dark post-apocalyptic zombie garden district/i),
    ).toBeInTheDocument();
  });

  it("opens a selected scenario play view and hides the other scenario cards", () => {
    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /start moonshiver manor/i }),
    );

    expect(screen.getByRole("heading", { name: /moonshiver manor/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /change adventure/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start runeveil sorcery mystery/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start suntrail explorer isles/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /adventure log/i })).toBeInTheDocument();
    expect(screen.getByText(/spooky, not gory/i)).toBeInTheDocument();
    expect(screen.getByText(/knock on the moon-shaped door/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/next action/i)).toHaveValue(
      "Start Moonshiver Manor. My hero lights a brave lantern and steps onto the creaky porch.",
    );
  });

  it("shows distinct intro copy for another selected scenario", () => {
    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /start ashgate zombie district/i }),
    );

    expect(screen.getByRole("heading", { name: /ashgate zombie district/i })).toBeInTheDocument();
    expect(screen.getByText(/shambling zombies tap at the greenhouse gates/i)).toBeInTheDocument();
    expect(screen.getByText(/decode the warning lights/i)).toBeInTheDocument();
    expect(screen.queryByText(/spooky, not gory/i)).not.toBeInTheDocument();
  });

  it("uses strongly card-specific intro details for Runeveil Sorcery Mystery", () => {
    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /start runeveil sorcery mystery/i }),
    );

    expect(screen.getByText(/rune-locked music box/i)).toBeInTheDocument();
    expect(screen.getByText(/trace the silver rune/i)).toBeInTheDocument();
  });

  it("lets a kid keep playing from the selected scenario composer", async () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(window.HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ response: "The lantern giggles and lights the path." }),
      ),
    );

    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /start suntrail explorer isles/i }),
    );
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
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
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

  it("lets kids go back and choose a different scenario", () => {
    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /start clockwork clue club/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /change adventure/i }));

    expect(screen.getByRole("heading", { name: /choose an adventure/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start runeveil sorcery mystery/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start clockwork clue club/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/next action/i)).not.toBeInTheDocument();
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

    fireEvent.click(
      screen.getByRole("button", { name: /start runeveil sorcery mystery/i }),
    );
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
