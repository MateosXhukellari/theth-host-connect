import { describe, expect, it } from "vitest";

import { priceLabel, replySchema } from "@/lib/pickup";

const base = {
  requestId: "a0000000-0000-4000-8000-000000000001",
  meetingPoint: "Theth centre bus stop",
  pickupTime: "14:30",
  vehicle: "",
  priceLek: null,
  replySq: "",
};

describe("price shown to the tourist", () => {
  it("shows a neighbour's trip as cost-sharing, never as a fare", () => {
    expect(priceLabel("neighbour", 500).main).toBe("Cost-sharing, where permitted");
    expect(priceLabel("neighbour", null).main).toBe("Cost-sharing, where permitted");
  });

  it("shows the host's own pickup as included when no price is given", () => {
    expect(priceLabel("host", null).main).toBe("Included");
  });

  it("shows the price in ALL for a licensed driver", () => {
    expect(priceLabel("driver", 1500).main).toBe("1,500 ALL");
  });
});

describe("host reply", () => {
  it("needs a meeting point and a time for a pickup", () => {
    expect(replySchema.safeParse({ ...base, option: "host", meetingPoint: "" }).success).toBe(
      false,
    );
    expect(replySchema.safeParse({ ...base, option: "driver", pickupTime: "" }).success).toBe(
      false,
    );
    expect(replySchema.safeParse({ ...base, option: "host" }).success).toBe(true);
  });

  it("lets the host say they cannot come without a meeting point or time", () => {
    expect(
      replySchema.safeParse({ ...base, option: "cannot", meetingPoint: "", pickupTime: "" })
        .success,
    ).toBe(true);
  });
});
