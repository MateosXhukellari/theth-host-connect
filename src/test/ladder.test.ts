import { describe, expect, it } from "vitest";

import {
  commitPlan,
  DRIVER_INBOX,
  inboxesOf,
  planCancel,
  planReply,
  planWithdraw,
  replyOptionsAt,
  responderAt,
  timelineLine,
  type LadderPlan,
  type LadderState,
  type Parties,
} from "@/lib/ladder";

const parties: Parties = {
  guesthouse: { id: "g-lugina", name: "Bujtina Lugina", hostName: "Pjetër" },
  backup: { id: "g-shkurta", name: "Bujtina Shkurta", hostName: "Dila" },
  driver: { name: "Agron", vehicle: "Furgon", priceLek: 2000 },
};
const at = "2026-12-12T12:00:00.000Z";
const fresh: LadderState = { status: "waiting", tier: 1, history: [] };

/** Applies a plan that must succeed and returns the new state. */
function apply(state: LadderState, plan: LadderPlan): LadderState {
  const next = commitPlan(state, plan);
  if (!next) throw new Error("the move should have applied");
  return next;
}

const confirm = (state: LadderState, option: "host" | "driver" | "neighbour") =>
  apply(state, planReply(state, parties, { tier: state.tier, option, at }));
const withdraw = (state: LadderState) => apply(state, planWithdraw(state, parties, { at }));
const decline = (state: LadderState) =>
  apply(state, planReply(state, parties, { tier: state.tier, option: "cannot", at }));

describe("backup ladder", () => {
  it("asks the own host first, then the neighbouring guesthouse, then the licensed driver", () => {
    expect(responderAt(1, parties)).toMatchObject({ role: "host", name: "Pjetër" });
    expect(responderAt(2, parties)).toMatchObject({ role: "backup", inbox: "g-shkurta" });
    expect(responderAt(3, parties)).toMatchObject({ role: "driver", inbox: DRIVER_INBOX });
    expect(inboxesOf(1, parties)).toEqual(["g-lugina"]);
    expect(inboxesOf(3, parties)).toEqual(["g-lugina", "g-shkurta", DRIVER_INBOX]);
  });

  it("moves to the backup guesthouse by itself when the host withdraws after confirming", () => {
    const confirmed = confirm(fresh, "neighbour");
    expect(confirmed).toMatchObject({ status: "confirmed", tier: 1 });
    const moved = withdraw(confirmed);
    expect(moved).toMatchObject({ status: "waiting", tier: 2 });
    expect(moved.history.map((entry) => `${entry.tier}:${entry.who}:${entry.event}`)).toEqual([
      "1:Pjetër:confirmed",
      "1:Pjetër:withdrew",
      "2:Dila:asked",
    ]);
    expect(confirm(moved, "host")).toMatchObject({ status: "confirmed", tier: 2 });
  });

  it("moves on when a step answers Nuk mundem, keeping the reason", () => {
    const plan = planReply(fresh, parties, {
      tier: 1,
      option: "cannot",
      at,
      note: "The road is closed.",
      noteSq: "Rruga është e mbyllur.",
    });
    const moved = apply(fresh, plan);
    expect(moved).toMatchObject({ status: "waiting", tier: 2 });
    expect(moved.history[0]).toMatchObject({
      event: "declined",
      note: "The road is closed.",
      note_sq: "Rruga është e mbyllur.",
    });
  });

  it("ends as unconfirmed, never confirmed, when all three steps fail", () => {
    const ended = decline(decline(decline(fresh)));
    expect(ended).toMatchObject({ status: "unconfirmed", tier: 3 });
    expect(ended.history.some((entry) => entry.event === "confirmed")).toBe(false);
    expect(ended.history.at(-1)?.event).toBe("unconfirmed");
    // The driver confirming and then withdrawing ends the same way.
    const driverConfirmed = confirm(decline(decline(fresh)), "driver");
    expect(withdraw(driverConfirmed)).toMatchObject({ status: "unconfirmed", tier: 3 });
    // Nothing can be answered or withdrawn after that.
    expect(planReply(ended, parties, { tier: 3, option: "driver", at })).toEqual({
      ok: false,
      problem: "closed",
    });
    expect(planWithdraw(ended, parties, { at }).ok).toBe(false);
  });

  it("offers each step only the answers that fit it", () => {
    expect(replyOptionsAt(1)).toEqual(["host", "driver", "neighbour", "cannot"]);
    expect(replyOptionsAt(2)).toEqual(["host", "cannot"]);
    expect(replyOptionsAt(3)).toEqual(["driver", "cannot"]);
    const atBackup = decline(fresh);
    expect(planReply(atBackup, parties, { tier: 2, option: "neighbour", at })).toEqual({
      ok: false,
      problem: "option",
    });
  });

  it("lets only a confirmed pickup be withdrawn", () => {
    expect(planWithdraw(fresh, parties, { at })).toEqual({ ok: false, problem: "not_confirmed" });
  });

  it("lets the tourist cancel at every step, waiting or confirmed, but not once unconfirmed", () => {
    const atBackup = decline(fresh);
    const atDriver = decline(atBackup);
    const stages = [
      fresh,
      confirm(fresh, "host"),
      atBackup,
      confirm(atBackup, "host"),
      atDriver,
      confirm(atDriver, "driver"),
    ];
    for (const stage of stages) {
      expect(apply(stage, planCancel(stage, at))).toMatchObject({
        status: "cancelled",
        tier: stage.tier,
      });
    }
    expect(planCancel(decline(atDriver), at).ok).toBe(false);
  });
});

describe("two people acting at once", () => {
  it("tourist cancel wins: the host's withdraw loses and nothing moves to the backup", () => {
    const confirmed = confirm(fresh, "host");
    // Both read the same confirmed request before either writes.
    const cancelPlan = planCancel(confirmed, at);
    const withdrawPlan = planWithdraw(confirmed, parties, { at });
    const afterCancel = apply(confirmed, cancelPlan);
    expect(commitPlan(afterCancel, withdrawPlan)).toBeNull();
    expect(afterCancel).toMatchObject({ status: "cancelled", tier: 1 });
    expect(planWithdraw(afterCancel, parties, { at })).toEqual({ ok: false, problem: "cancelled" });
  });

  it("host withdraw wins: the stale cancel loses, and a cancel planned again still works", () => {
    const confirmed = confirm(fresh, "host");
    const cancelPlan = planCancel(confirmed, at);
    const moved = withdraw(confirmed);
    expect(commitPlan(moved, cancelPlan)).toBeNull();
    expect(apply(moved, planCancel(moved, at))).toMatchObject({ status: "cancelled", tier: 2 });
  });

  it("two backups accepting at once: the first is confirmed, the second is told it is answered", () => {
    const atBackup = decline(fresh);
    const first = planReply(atBackup, parties, { tier: 2, option: "host", at });
    const second = planReply(atBackup, parties, { tier: 2, option: "host", at });
    const confirmed = apply(atBackup, first);
    expect(commitPlan(confirmed, second)).toBeNull();
    expect(confirmed.history.filter((entry) => entry.event === "confirmed")).toHaveLength(1);
    expect(planReply(confirmed, parties, { tier: 2, option: "host", at })).toEqual({
      ok: false,
      problem: "answered",
    });
  });

  it("an answer from a step the request has already left does nothing", () => {
    const atBackup = decline(fresh);
    expect(planReply(atBackup, parties, { tier: 1, option: "host", at })).toEqual({
      ok: false,
      problem: "moved",
    });
  });
});

describe("timeline in the tourist's language", () => {
  const entry = {
    tier: 2,
    role: "backup",
    who: "Dila",
    event: "confirmed",
    at: "2026-12-12T12:05:00.000Z",
  } as const;

  it("writes each step in the chosen language with Theth local time", () => {
    expect(timelineLine(entry, "it")).toEqual({
      time: "13:05",
      actor: "Opzione 2 di 3 · Dila (guesthouse vicina)",
      text: "Passaggio confermato",
      note: null,
    });
    expect(timelineLine(entry, "en").actor).toBe("Option 2 of 3 · Dila (neighbouring guesthouse)");
    expect(timelineLine(entry, "he").text).toBe("האיסוף אושר");
  });

  it("carries the translated reason of a withdrawal", () => {
    const line = timelineLine({ ...entry, event: "withdrew", note: "La macchina è rotta." }, "it");
    expect(line).toMatchObject({ text: "Non può più venire", note: "La macchina è rotta." });
  });
});
