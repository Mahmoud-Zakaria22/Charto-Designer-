import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { isSameOriginMutation } from "./same-origin";

describe("isSameOriginMutation", () => {
  it("accepts same-origin mutations and rejects cross-site origins", () => {
    const same = new NextRequest("https://app.charto.test/api/state", {
      headers: { origin: "https://app.charto.test" },
      method: "PUT",
    });
    const cross = new NextRequest("https://app.charto.test/api/state", {
      headers: { origin: "https://attacker.example" },
      method: "PUT",
    });
    expect(isSameOriginMutation(same)).toBe(true);
    expect(isSameOriginMutation(cross)).toBe(false);
  });
});
