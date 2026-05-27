import { describe, expect, it } from "vitest";
import { getDeviceLabel } from "./device-label";

describe("getDeviceLabel", () => {
  it("detects common family devices from user agent strings", () => {
    expect(
      getDeviceLabel(
        "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      ),
    ).toBe("iPad");
    expect(
      getDeviceLabel(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      ),
    ).toBe("iPhone");
    expect(getDeviceLabel("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)")).toBe(
      "Mac",
    );
  });

  it("falls back when the user agent is empty", () => {
    expect(getDeviceLabel("")).toBe("This device");
  });
});
