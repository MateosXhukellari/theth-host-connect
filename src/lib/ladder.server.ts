import type { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import {
  LADDER_PROBLEMS_SQ,
  planCancel,
  planReply,
  planWithdraw,
  responderAt,
  type LadderPlan,
  type LadderState,
  type Parties,
} from "./ladder";
import {
  cancelProblem,
  defaultReplySq,
  touristLang,
  translationOutputSchema,
  type ActionResult,
  type PickupRequest,
  type ReplyInput,
  type WithdrawInput,
} from "./pickup";
import {
  aiFailure,
  fetchRequest,
  generateJson,
  GONE,
  translateInstructions,
} from "./pickup.server";

type Patch = Database["public"]["Tables"]["pickup_requests"]["Update"];

const GONE_SQ = "Kjo kërkesë nuk ekziston më.";
const NO_CONFIRMATION: Patch = {
  reply_option: null,
  meeting_point: null,
  pickup_time: null,
  vehicle: null,
  price_lek: null,
  reply_sq: null,
  reply_en: null,
  replied_at: null,
};

function stateOf(request: PickupRequest): LadderState {
  return { status: request.status, tier: request.tier, history: request.history };
}

function partiesOf(request: PickupRequest): Parties {
  return { guesthouse: request.guesthouse, backup: request.backup, driver: request.driver };
}

/**
 * Writes a planned ladder move. The UPDATE itself checks the status and step the plan was made
 * for, so when two people act at once (host and tourist, or two backups) the second one loses
 * cleanly and nothing is half-written.
 */
async function applyPlan(
  id: string,
  plan: Extract<LadderPlan, { ok: true }>,
  patch: Patch,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("pickup_requests")
    .update({
      ...patch,
      status: plan.next.status,
      tier: plan.next.tier,
      tier_history: plan.next.history,
    })
    .eq("id", id)
    .eq("status", plan.guard.status)
    .eq("tier", plan.guard.tier)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data !== null;
}

async function translate(
  language: string,
  replySq: string,
  meetingPoint: string,
  vehicle: string,
): Promise<z.infer<typeof translationOutputSchema>> {
  return generateJson(
    "host_reply_translation",
    translateInstructions(language),
    [`Host's reply:\n${replySq}`, `Meeting point: ${meetingPoint}`, `Vehicle: ${vehicle}`].join(
      "\n\n",
    ),
    {
      type: "object",
      properties: {
        translation: { type: "string" },
        meeting_point: { type: "string" },
        vehicle: { type: "string" },
      },
      required: ["translation", "meeting_point", "vehicle"],
      additionalProperties: false,
    },
    translationOutputSchema,
  );
}

/** Why a host-side action lost, read from the request as it is now. */
async function lostBecause(
  id: string,
  replan: (request: PickupRequest) => LadderPlan,
): Promise<ActionResult> {
  const current = await fetchRequest(id);
  if (!current) return { ok: false, message: GONE_SQ };
  const plan = replan(current);
  return {
    ok: false,
    message: plan.ok ? "Diçka nuk shkoi. Provoni përsëri." : LADDER_PROBLEMS_SQ[plan.problem],
  };
}

export async function replyToPickupRequest(input: ReplyInput): Promise<ActionResult> {
  const request = await fetchRequest(input.requestId);
  if (!request) return { ok: false, message: GONE_SQ };
  const parties = partiesOf(request);
  const at = new Date().toISOString();
  const reply = { tier: input.tier, option: input.option, at };
  // Check the move before spending an AI call on it.
  const check = planReply(stateOf(request), parties, reply);
  if (!check.ok) return { ok: false, message: LADDER_PROBLEMS_SQ[check.problem] };

  const language = touristLang(request.touristLang).name;
  const replan = (current: PickupRequest) => planReply(stateOf(current), partiesOf(current), reply);

  if (input.option === "cannot") {
    // "Nuk mundem" hands the request to the next step; the words are kept as the reason.
    let note: string | undefined;
    if (input.replySq !== "") {
      try {
        note = (await translate(language, input.replySq, "", "")).translation;
      } catch (error) {
        return aiFailure(error, "sq");
      }
    }
    const plan = planReply(stateOf(request), parties, { ...reply, note, noteSq: input.replySq });
    if (!plan.ok) return { ok: false, message: LADDER_PROBLEMS_SQ[plan.problem] };
    const won = await applyPlan(request.id, plan, NO_CONFIRMATION);
    return won ? { ok: true, id: request.id } : lostBecause(request.id, replan);
  }

  const replySq =
    input.replySq === ""
      ? defaultReplySq(input.option, input.meetingPoint, input.pickupTime)
      : input.replySq;
  // The licensed driver's price is fixed; it is never typed in or changed by the reply.
  const driver = responderAt(input.tier, parties).role === "driver" ? request.driver : null;
  const vehicle = input.vehicle === "" && driver ? driver.vehicle : input.vehicle;

  let translation: z.infer<typeof translationOutputSchema>;
  try {
    translation = await translate(language, replySq, input.meetingPoint, vehicle);
  } catch (error) {
    return aiFailure(error, "sq");
  }

  const won = await applyPlan(request.id, check, {
    reply_option: input.option,
    meeting_point: translation.meeting_point || input.meetingPoint,
    pickup_time: input.pickupTime,
    vehicle: vehicle === "" ? null : translation.vehicle || vehicle,
    price_lek: driver ? driver.priceLek : input.priceLek,
    reply_sq: replySq,
    reply_en: translation.translation,
    replied_at: at,
  });
  return won ? { ok: true, id: request.id } : lostBecause(request.id, replan);
}

/** The responder who confirmed can no longer come: the request moves to the next step by itself. */
export async function withdrawPickupRequest(input: WithdrawInput): Promise<ActionResult> {
  const request = await fetchRequest(input.requestId);
  if (!request) return { ok: false, message: GONE_SQ };
  const at = new Date().toISOString();
  const check = planWithdraw(stateOf(request), partiesOf(request), { at });
  if (!check.ok) return { ok: false, message: LADDER_PROBLEMS_SQ[check.problem] };

  let note: string | undefined;
  if (input.reasonSq !== "") {
    try {
      note = (await translate(touristLang(request.touristLang).name, input.reasonSq, "", ""))
        .translation;
    } catch (error) {
      return aiFailure(error, "sq");
    }
  }
  const plan = planWithdraw(stateOf(request), partiesOf(request), {
    at,
    note,
    noteSq: input.reasonSq,
  });
  if (!plan.ok) return { ok: false, message: LADDER_PROBLEMS_SQ[plan.problem] };
  const won = await applyPlan(request.id, plan, NO_CONFIRMATION);
  return won
    ? { ok: true, id: request.id }
    : lostBecause(request.id, (current) =>
        planWithdraw(stateOf(current), partiesOf(current), { at }),
      );
}

/** The tourist cancels, at any step while waiting or confirmed. */
export async function cancelPickupRequest(id: string): Promise<ActionResult> {
  // A host may answer or withdraw at the same moment; then the cancel is planned again from the
  // new state, because a waiting or confirmed pickup can still be cancelled.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const request = await fetchRequest(id);
    if (!request) return { ok: false, message: GONE };
    const at = new Date().toISOString();
    const plan = planCancel(stateOf(request), at);
    if (!plan.ok) {
      return {
        ok: false,
        message: cancelProblem(request.status) ?? "The pickup could not be cancelled. Try again.",
      };
    }
    if (await applyPlan(id, plan, { cancelled_at: at })) return { ok: true, id };
  }
  return { ok: false, message: "The pickup could not be cancelled. Try again." };
}
