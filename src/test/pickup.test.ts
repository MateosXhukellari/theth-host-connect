import { describe, expect, it } from "vitest";

import {
  arrivalProblem,
  cancelProblem,
  canRemind,
  createRequestSchema,
  draftOutputSchema,
  guestSpeaksSq,
  langAttrs,
  MAX_DRAFT_CHARS,
  MAX_TRANSLATION_CHARS,
  translationOutputSchema,
  FAR_ARRIVAL_MESSAGE,
  PAST_ARRIVAL_MESSAGE,
  pickupBeforeArrival,
  priceLabel,
  replySchema,
  sentAgo,
  walkingCaution,
} from "@/lib/pickup";

const base = {
  requestId: "a0000000-0000-4000-8000-000000000001",
  tier: 1,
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

// 12 December 2026, 10:00 UTC is 11:00 in Theth (Europe/Tirane, winter time).
const now = new Date("2026-12-12T10:00:00Z");

describe("arrival time", () => {
  it("blocks an arrival that has already passed in Theth local time", () => {
    expect(arrivalProblem("2026-12-11T14:30", now)).toBe(PAST_ARRIVAL_MESSAGE);
    expect(arrivalProblem("2026-12-12T10:59", now)).toBe(PAST_ARRIVAL_MESSAGE);
  });

  it("accepts today with a later time", () => {
    expect(arrivalProblem("2026-12-12T11:00", now)).toBeNull();
    expect(arrivalProblem("2026-12-12T18:45", now)).toBeNull();
  });

  it("limits arrivals to one year ahead", () => {
    expect(arrivalProblem("2027-12-12T11:00", now)).toBeNull();
    expect(arrivalProblem("2027-12-12T11:01", now)).toBe(FAR_ARRIVAL_MESSAGE);
  });

  it("rejects a past arrival sent straight to the server", () => {
    const result = createRequestSchema.safeParse({
      guesthouseId: "a0000000-0000-4000-8000-000000000001",
      arrivalPoint: "Theth centre bus stop",
      arrivalAt: "2020-06-01T14:30",
      people: 2,
      luggage: "small",
      note: "",
      touristLang: "en",
    });
    expect(result.success).toBe(false);
  });
});

describe("pickup before arrival", () => {
  it("flags a pickup time earlier than the arrival time, not an equal or later one", () => {
    expect(pickupBeforeArrival("14:00", "2026-12-13T14:30:00")).toBe(true);
    expect(pickupBeforeArrival("14:30", "2026-12-13T14:30:00")).toBe(false);
    expect(pickupBeforeArrival("15:00", "2026-12-13T14:30:00")).toBe(false);
  });
});

describe("cancelling", () => {
  it("allows cancelling only a waiting or confirmed pickup", () => {
    expect(cancelProblem("waiting")).toBeNull();
    expect(cancelProblem("confirmed")).toBeNull();
    expect(cancelProblem("cancelled")).not.toBeNull();
    expect(cancelProblem("declined")).not.toBeNull();
  });
});

describe("plan B", () => {
  it("warns about walking for 8 km or more, or with large luggage", () => {
    expect(walkingCaution(8, "small")).toBe("Not advised after dark or with large luggage.");
    expect(walkingCaution(2, "large")).toBe("Not advised after dark or with large luggage.");
    expect(walkingCaution(6, "small")).toBeNull();
  });

  it("says how long ago the request was sent", () => {
    expect(sentAgo(0)).toBe("Sent just now");
    expect(sentAgo(12)).toBe("Sent 12 min ago");
  });

  it("allows one reminder, only after 20 minutes without a reply", () => {
    const createdAt = "2026-12-12T10:00:00Z";
    const at = (minutes: number) => Date.parse(createdAt) + minutes * 60_000;
    const waiting = { status: "waiting" as const, remindedAt: null, createdAt };
    expect(canRemind(waiting, at(19))).toBe(false);
    expect(canRemind(waiting, at(20))).toBe(true);
    expect(canRemind({ ...waiting, remindedAt: "2026-12-12T10:21:00Z" }, at(40))).toBe(false);
    expect(canRemind({ ...waiting, status: "confirmed" }, at(40))).toBe(false);
  });
});

describe("tourist language", () => {
  it("tells the host the guest's language in Albanian", () => {
    expect(guestSpeaksSq("it")).toBe("Mysafiri flet italisht");
  });

  it("renders Hebrew right-to-left and the other languages left-to-right", () => {
    expect(langAttrs("he")).toEqual({ lang: "he", dir: "rtl" });
    expect(langAttrs("pl").dir).toBe("ltr");
  });

  it("only accepts the supported languages on a request", () => {
    const request = {
      guesthouseId: "a0000000-0000-4000-8000-000000000001",
      arrivalPoint: "Theth centre bus stop",
      arrivalAt: "2999-01-01T10:00",
      people: 2,
      luggage: "small",
      note: "",
    };
    expect(
      createRequestSchema.safeParse({ ...request, touristLang: "es" }).error?.issues[0]?.path,
    ).toEqual(["touristLang"]);
  });
});

describe("AI output checks", () => {
  it("refuses an empty or overlong Albanian draft", () => {
    expect(draftOutputSchema.safeParse({ albanian: "   ", meaning: "Hello" }).success).toBe(false);
    expect(
      draftOutputSchema.safeParse({ albanian: "a".repeat(MAX_DRAFT_CHARS + 1), meaning: "Hello" })
        .success,
    ).toBe(false);
    expect(
      draftOutputSchema.safeParse({ albanian: "a".repeat(MAX_DRAFT_CHARS), meaning: "Hello" })
        .success,
    ).toBe(true);
  });

  it("refuses an empty or overlong translation and trims a good one", () => {
    const rest = { meeting_point: "", vehicle: "" };
    expect(translationOutputSchema.safeParse({ translation: "", ...rest }).success).toBe(false);
    expect(
      translationOutputSchema.safeParse({
        translation: "a".repeat(MAX_TRANSLATION_CHARS + 1),
        ...rest,
      }).success,
    ).toBe(false);
    expect(translationOutputSchema.parse({ translation: "  Ciao!  ", ...rest }).translation).toBe(
      "Ciao!",
    );
  });
});

describe("voice notes and demo view", () => {
  it("accepts a normal recording and refuses empty, oversized or non-audio uploads", async () => {
    const { voiceProblem, voiceNoteSchema, MAX_VOICE_BYTES, MIN_VOICE_BYTES } =
      await import("@/lib/pickup");
    expect(voiceProblem(40_000, "audio/webm;codecs=opus")).toBeNull();
    expect(voiceProblem(40_000, "audio/mp4")).toBeNull();
    expect(voiceProblem(MIN_VOICE_BYTES - 1, "audio/webm")).toBe("empty");
    expect(voiceProblem(MAX_VOICE_BYTES + 1, "audio/webm")).toBe("large");
    expect(voiceProblem(40_000, "video/mp4")).toBe("type");
    const big = new Blob([new Uint8Array(MAX_VOICE_BYTES + 1)], { type: "audio/webm" });
    expect(voiceNoteSchema.safeParse({ audio: big }).success).toBe(false);
    expect(voiceNoteSchema.safeParse({ audio: "not audio" }).success).toBe(false);
    const fine = new Blob([new Uint8Array(5000)], { type: "audio/webm" });
    expect(voiceNoteSchema.safeParse({ audio: fine }).success).toBe(true);
  });

  it("records for at most 60 seconds and shows the timer as m:ss", async () => {
    const { MAX_VOICE_SECONDS, recordingClock } = await import("@/lib/pickup");
    expect(MAX_VOICE_SECONDS).toBe(60);
    expect(recordingClock(7)).toBe("0:07");
    expect(recordingClock(60)).toBe("1:00");
  });

  it("adds a transcript after what the host typed, within the reply limit", async () => {
    const { appendTranscript, MAX_REPLY_CHARS } = await import("@/lib/pickup");
    expect(appendTranscript("", " Vij vetë. ")).toBe("Vij vetë.");
    expect(appendTranscript("Mirë se vini!", "Vij vetë.")).toBe("Mirë se vini! Vij vetë.");
    expect(appendTranscript("a".repeat(590), "b".repeat(50))).toHaveLength(MAX_REPLY_CHARS);
  });

  it("opens demo mode only for ?view=demo and falls back to the tourist view", async () => {
    const { viewOf } = await import("@/lib/pickup");
    expect(viewOf("demo")).toBe("demo");
    expect(viewOf("host")).toBe("host");
    expect(viewOf("anything")).toBe("tourist");
    expect(viewOf(undefined)).toBe("tourist");
  });
});
