import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiceRoller } from "./DiceRoller";

describe("DiceRoller", () => {
  it("shows a roll result after rolling", () => {
    render(<DiceRoller />);

    fireEvent.click(screen.getByRole("button", { name: /roll d20/i }));

    expect(screen.getByText(/latest roll/i)).toBeInTheDocument();
    expect(screen.getByText(/=/)).toBeInTheDocument();
  });
});
