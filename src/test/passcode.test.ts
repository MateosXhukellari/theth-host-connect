import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));

import { passcodeMatches, resetDemoRequests } from "@/lib/pickup.server";

describe("demo reset passcode", () => {
  it("matches only the exact passcode", async () => {
    expect(await passcodeMatches("theth-2026", "theth-2026")).toBe(true);
    expect(await passcodeMatches("theth-2027", "theth-2026")).toBe(false);
    expect(await passcodeMatches("", "theth-2026")).toBe(false);
  });

  it("refuses a reset with the wrong passcode, and when no passcode is configured", async () => {
    vi.stubEnv("DEMO_RESET_PASSCODE", "theth-2026");
    const wrong = await resetDemoRequests("wrong");
    expect(wrong.ok).toBe(false);
    // The exact words the pitch operator sees: a clear "nothing was deleted".
    if (!wrong.ok) expect(wrong.message).toBe("That passcode isn't right. Nothing was deleted.");
    vi.stubEnv("DEMO_RESET_PASSCODE", "");
    const unset = await resetDemoRequests("");
    expect(unset.ok).toBe(false);
    if (!unset.ok) expect(unset.message).toContain("Nothing was deleted.");
    vi.unstubAllEnvs();
  });
});
