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
    expect((await resetDemoRequests("wrong")).ok).toBe(false);
    vi.stubEnv("DEMO_RESET_PASSCODE", "");
    expect((await resetDemoRequests("")).ok).toBe(false);
    vi.unstubAllEnvs();
  });
});
