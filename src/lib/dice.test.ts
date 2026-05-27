import { describe, expect, it } from "vitest";
import { roll4d6DropLowest, rollDie, rollDice } from "./dice";

describe("rollDie", () => {
  it("returns values within die range", () => {
    const values = new Set<number>();
    let index = 0;
    const sequence = [0, 0.99, 0.5, 0.25];
    const random = () => sequence[index++ % sequence.length] ?? 0.5;

    for (let attempt = 0; attempt < 40; attempt += 1) {
      values.add(rollDie(20, random));
    }

    expect([...values].every((value) => value >= 1 && value <= 20)).toBe(true);
  });
});

describe("rollDice", () => {
  it("sums multiple dice", () => {
    const random = () => 0;
    expect(rollDice(3, 6, random)).toEqual({
      sides: 6,
      count: 3,
      rolls: [1, 1, 1],
      total: 3,
    });
  });
});

describe("roll4d6DropLowest", () => {
  it("drops the lowest die", () => {
    let call = 0;
    const random = () => {
      const values = [0, 0, 0.99, 0.99];
      return values[call++] ?? 0.99;
    };

    expect(roll4d6DropLowest(random)).toBe(13);
  });
});
