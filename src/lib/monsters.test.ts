import { describe, expect, it } from "vitest";
import {
  scaledMonsterDamage,
  scaledMonsterDc,
  xpForMonsterDefeat,
} from "./monsters";

describe("monster scaling", () => {
  it("raises DC and damage with party level", () => {
    expect(scaledMonsterDc(1, "standard")).toBe(11);
    expect(scaledMonsterDc(5, "standard")).toBe(15);
    expect(scaledMonsterDc(5, "elite")).toBe(17);
    expect(scaledMonsterDamage(1, "standard")).toBe(2);
    expect(scaledMonsterDamage(5, "boss")).toBe(8);
  });

  it("awards more XP for tougher foes and higher levels", () => {
    expect(xpForMonsterDefeat(1, "minion")).toBe(12);
    expect(xpForMonsterDefeat(3, "standard")).toBe(45);
    expect(xpForMonsterDefeat(3, "boss")).toBe(135);
  });
});
