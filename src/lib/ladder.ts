import {
  REPLY_LABELS,
  REPLY_OPTIONS,
  replyOptionSchema,
  tierSchema,
  type Guesthouse,
  type ReplyOption,
  type RequestStatus,
  type Tier,
  type TouristLang,
} from "./pickup";
import { z } from "zod";

/**
 * The backup ladder. Each step has one responder, and a step that fails (the responder says
 * "Nuk mundem", or withdraws after confirming) hands the request to the next step by itself:
 *   1. the tourist's own host, who arranges a neighbour already making the trip, comes
 *      themself or sends a driver
 *   2. the neighbouring (backup) guesthouse
 *   3. the licensed local driver with a known price
 * After step 3 fails the request is "unconfirmed": the app never claims a pickup that isn't there.
 */
export const LAST_TIER: Tier = 3;

export const tierEventSchema = z.object({
  tier: tierSchema,
  role: z.enum(["host", "backup", "driver", "tourist"]),
  who: z.string().max(120),
  event: z.enum(["asked", "confirmed", "withdrew", "declined", "cancelled", "unconfirmed"]),
  option: replyOptionSchema.optional(),
  /** The responder's reason in the tourist's language, and the Albanian original. */
  note: z.string().max(1200).optional(),
  note_sq: z.string().max(600).optional(),
  at: z.string().max(40),
});
export type TierEvent = z.infer<typeof tierEventSchema>;
export type TierRole = TierEvent["role"];

export function parseHistory(value: unknown): TierEvent[] {
  return z.array(tierEventSchema).catch([]).parse(value);
}

export interface LicensedDriver {
  name: string;
  vehicle: string;
  priceLek: number;
}
export type BackupGuesthouse = Pick<Guesthouse, "id" | "name" | "hostName">;

export interface Parties {
  guesthouse: Pick<Guesthouse, "id" | "name" | "hostName">;
  backup: BackupGuesthouse | null;
  driver: LicensedDriver | null;
}

/** Inbox key for the licensed driver in the host-side filter. */
export const DRIVER_INBOX = "driver";

export interface Responder {
  role: Exclude<TierRole, "tourist">;
  name: string;
  /** The guesthouse the responder belongs to; a driver has none. */
  place: string | null;
  inbox: string;
}

/** Who answers at a step, and in which inbox the request sits. */
export function responderAt(tier: Tier, parties: Parties): Responder {
  if (tier === 1) {
    const { guesthouse } = parties;
    return {
      role: "host",
      name: guesthouse.hostName,
      place: guesthouse.name,
      inbox: guesthouse.id,
    };
  }
  if (tier === 2) {
    return {
      role: "backup",
      name: parties.backup?.hostName ?? "Bujtina rezervë",
      place: parties.backup?.name ?? null,
      inbox: parties.backup?.id ?? parties.guesthouse.id,
    };
  }
  return {
    role: "driver",
    name: parties.driver?.name ?? "Transportuesi i licencuar",
    place: null,
    inbox: DRIVER_INBOX,
  };
}

/** Inboxes that show a request: its own guesthouse, plus every backup it has reached. */
export function inboxesOf(tier: Tier, parties: Parties): string[] {
  const inboxes = [parties.guesthouse.id];
  if (tier >= 2) inboxes.push(responderAt(2, parties).inbox);
  if (tier >= 3) inboxes.push(DRIVER_INBOX);
  return inboxes;
}

/** The one-tap answers that make sense at each step. */
export function replyOptionsAt(tier: Tier): readonly ReplyOption[] {
  if (tier === 1) return REPLY_OPTIONS;
  return tier === 2 ? ["host", "cannot"] : ["driver", "cannot"];
}

export const TIER_LABELS: Record<Tier, { sq: string; en: string }> = {
  1: { sq: "Mikpritësi juaj (fqinji ose vetë)", en: "your host's arrangement" },
  2: { sq: "Bujtina rezervë", en: "neighbouring guesthouse" },
  3: { sq: "Transportuesi i licencuar", en: "licensed local driver" },
};

export interface LadderState {
  status: RequestStatus;
  tier: Tier;
  history: TierEvent[];
}

export type LadderProblem =
  "cancelled" | "answered" | "moved" | "not_confirmed" | "option" | "closed";

export type LadderPlan =
  | {
      ok: true;
      /** The UPDATE only applies while the row still has this status and step. */
      guard: { status: RequestStatus; tier: Tier };
      next: LadderState;
      outcome: "confirmed" | "moved" | "unconfirmed" | "cancelled";
    }
  | { ok: false; problem: LadderProblem };

interface Act {
  at: string;
  note?: string | undefined;
  noteSq?: string | undefined;
}

function noteFields(act: Act): Pick<TierEvent, "note" | "note_sq"> {
  return {
    ...(act.note ? { note: act.note } : {}),
    ...(act.noteSq ? { note_sq: act.noteSq } : {}),
  };
}

/** A step failed: hand over to the next one, or end honestly as unconfirmed after the last. */
function fail(
  state: LadderState,
  parties: Parties,
  event: "withdrew" | "declined",
  act: Act,
): LadderPlan {
  const actor = responderAt(state.tier, parties);
  const failed: TierEvent = {
    tier: state.tier,
    role: actor.role,
    who: actor.name,
    event,
    ...noteFields(act),
    at: act.at,
  };
  const guard = { status: state.status, tier: state.tier };
  const nextTier = tierSchema.safeParse(state.tier + 1);
  if (!nextTier.success) {
    return {
      ok: true,
      guard,
      outcome: "unconfirmed",
      next: {
        status: "unconfirmed",
        tier: state.tier,
        history: [
          ...state.history,
          failed,
          { tier: state.tier, role: actor.role, who: actor.name, event: "unconfirmed", at: act.at },
        ],
      },
    };
  }
  const asked = responderAt(nextTier.data, parties);
  return {
    ok: true,
    guard,
    outcome: "moved",
    next: {
      status: "waiting",
      tier: nextTier.data,
      history: [
        ...state.history,
        failed,
        { tier: nextTier.data, role: asked.role, who: asked.name, event: "asked", at: act.at },
      ],
    },
  };
}

/** The responder at `tier` answers a waiting request. */
export function planReply(
  state: LadderState,
  parties: Parties,
  reply: Act & { tier: Tier; option: ReplyOption },
): LadderPlan {
  if (state.status === "cancelled") return { ok: false, problem: "cancelled" };
  if (state.status === "unconfirmed" || state.status === "declined") {
    return { ok: false, problem: "closed" };
  }
  if (state.tier !== reply.tier) return { ok: false, problem: "moved" };
  if (state.status !== "waiting") return { ok: false, problem: "answered" };
  if (!replyOptionsAt(reply.tier).includes(reply.option)) return { ok: false, problem: "option" };
  if (reply.option === "cannot") return fail(state, parties, "declined", reply);
  const actor = responderAt(state.tier, parties);
  return {
    ok: true,
    guard: { status: "waiting", tier: state.tier },
    outcome: "confirmed",
    next: {
      status: "confirmed",
      tier: state.tier,
      history: [
        ...state.history,
        {
          tier: state.tier,
          role: actor.role,
          who: actor.name,
          event: "confirmed",
          option: reply.option,
          at: reply.at,
        },
      ],
    },
  };
}

/** The responder who confirmed can no longer come. Only a confirmed pickup can be withdrawn. */
export function planWithdraw(state: LadderState, parties: Parties, act: Act): LadderPlan {
  if (state.status === "cancelled") return { ok: false, problem: "cancelled" };
  if (state.status !== "confirmed") return { ok: false, problem: "not_confirmed" };
  return fail(state, parties, "withdrew", act);
}

/** The tourist cancels: allowed at every step while the request is waiting or confirmed. */
export function planCancel(state: LadderState, at: string): LadderPlan {
  if (state.status === "cancelled") return { ok: false, problem: "cancelled" };
  if (state.status !== "waiting" && state.status !== "confirmed") {
    return { ok: false, problem: "closed" };
  }
  return {
    ok: true,
    guard: { status: state.status, tier: state.tier },
    outcome: "cancelled",
    next: {
      status: "cancelled",
      tier: state.tier,
      history: [
        ...state.history,
        { tier: state.tier, role: "tourist", who: "", event: "cancelled", at },
      ],
    },
  };
}

/**
 * What the guarded UPDATE does: a plan made from an older snapshot only applies while the row
 * still has the status and step it was planned for. Otherwise it loses and nothing changes.
 */
export function commitPlan(current: LadderState, plan: LadderPlan): LadderState | null {
  if (!plan.ok) return null;
  return current.status === plan.guard.status && current.tier === plan.guard.tier
    ? plan.next
    : null;
}

export const LADDER_PROBLEMS_SQ: Record<LadderProblem, string> = {
  cancelled: "Mysafiri e anuloi këtë kërkesë. Përgjigjja nuk u dërgua.",
  answered: "Kësaj kërkese i është dhënë tashmë përgjigje.",
  moved: "Kjo kërkesë ka kaluar te dikush tjetër. Nuk keni nevojë të bëni asgjë.",
  not_confirmed: "Kjo marrje nuk është më e konfirmuar.",
  option: "Kjo përgjigje nuk vlen për këtë kërkesë.",
  closed: "Kjo kërkesë është mbyllur.",
};

/** The last step that failed, for the "moved to the next option" card. */
export function lastFailure(history: readonly TierEvent[]): TierEvent | null {
  return (
    history.findLast((entry) => entry.event === "withdrew" || entry.event === "declined") ?? null
  );
}

type Phrases = {
  option: (tier: Tier) => string;
  roles: Record<TierRole, string>;
  events: Record<TierEvent["event"], string>;
};

/** Timeline wording in each tourist language. Short, name-free sentences so grammar stays simple. */
const TIMELINE: Record<TouristLang, Phrases> = {
  en: {
    option: (tier) => `Option ${tier} of 3`,
    roles: {
      host: "your host",
      backup: "neighbouring guesthouse",
      driver: "licensed driver",
      tourist: "you",
    },
    events: {
      asked: "Request sent",
      confirmed: "Pickup confirmed",
      withdrew: "Can no longer come",
      declined: "Cannot do the pickup",
      cancelled: "You cancelled the pickup",
      unconfirmed: "No pickup confirmed",
    },
  },
  de: {
    option: (tier) => `Option ${tier} von 3`,
    roles: {
      host: "Ihr Gastgeber",
      backup: "Nachbar-Gästehaus",
      driver: "lizenzierter Fahrer",
      tourist: "Sie",
    },
    events: {
      asked: "Anfrage gesendet",
      confirmed: "Abholung bestätigt",
      withdrew: "Kann doch nicht kommen",
      declined: "Kann die Abholung nicht übernehmen",
      cancelled: "Sie haben die Abholung storniert",
      unconfirmed: "Keine Abholung bestätigt",
    },
  },
  it: {
    option: (tier) => `Opzione ${tier} di 3`,
    roles: {
      host: "il tuo host",
      backup: "guesthouse vicina",
      driver: "autista autorizzato",
      tourist: "tu",
    },
    events: {
      asked: "Richiesta inviata",
      confirmed: "Passaggio confermato",
      withdrew: "Non può più venire",
      declined: "Non può occuparsi del passaggio",
      cancelled: "Hai annullato il passaggio",
      unconfirmed: "Nessun passaggio confermato",
    },
  },
  fr: {
    option: (tier) => `Option ${tier} sur 3`,
    roles: {
      host: "votre hôte",
      backup: "maison d'hôtes voisine",
      driver: "chauffeur agréé",
      tourist: "vous",
    },
    events: {
      asked: "Demande envoyée",
      confirmed: "Prise en charge confirmée",
      withdrew: "Ne peut plus venir",
      declined: "Ne peut pas assurer la prise en charge",
      cancelled: "Vous avez annulé la prise en charge",
      unconfirmed: "Aucune prise en charge confirmée",
    },
  },
  pl: {
    option: (tier) => `Opcja ${tier} z 3`,
    roles: {
      host: "Twój gospodarz",
      backup: "sąsiedni pensjonat",
      driver: "licencjonowany kierowca",
      tourist: "Ty",
    },
    events: {
      asked: "Prośba wysłana",
      confirmed: "Odbiór potwierdzony",
      withdrew: "Nie może już przyjechać",
      declined: "Nie może zorganizować odbioru",
      cancelled: "Odbiór anulowany przez Ciebie",
      unconfirmed: "Brak potwierdzonego odbioru",
    },
  },
  cs: {
    option: (tier) => `Možnost ${tier} ze 3`,
    roles: {
      host: "váš hostitel",
      backup: "sousední penzion",
      driver: "licencovaný řidič",
      tourist: "vy",
    },
    events: {
      asked: "Žádost odeslána",
      confirmed: "Odvoz potvrzen",
      withdrew: "Už nemůže přijet",
      declined: "Nemůže odvoz zajistit",
      cancelled: "Odvoz jste zrušili",
      unconfirmed: "Žádný odvoz není potvrzen",
    },
  },
  he: {
    option: (tier) => `אפשרות ${tier} מתוך 3`,
    roles: {
      host: "המארח שלך",
      backup: "בית הארחה שכן",
      driver: "נהג מורשה",
      tourist: "את/ה",
    },
    events: {
      asked: "הבקשה נשלחה",
      confirmed: "האיסוף אושר",
      withdrew: "לא יוכל להגיע",
      declined: "לא יכול לבצע את האיסוף",
      cancelled: "ביטלת את האיסוף",
      unconfirmed: "אין איסוף מאושר",
    },
  },
};

/** "14:05" in Theth local time, the same on the server and in every browser. */
export function tiraneClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Tirane",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export interface TimelineLine {
  time: string;
  /** "Option 2 of 3 · Dila (neighbouring guesthouse)" */
  actor: string;
  text: string;
  note: string | null;
}

/** One timeline row in the tourist's language. */
export function timelineLine(entry: TierEvent, lang: TouristLang): TimelineLine {
  const phrases = TIMELINE[lang];
  const role = phrases.roles[entry.role];
  const person = entry.role === "tourist" || entry.who === "" ? role : `${entry.who} (${role})`;
  return {
    time: tiraneClock(entry.at),
    actor: `${phrases.option(entry.tier)} · ${person}`,
    text: phrases.events[entry.event],
    note: entry.note ?? null,
  };
}

/** Host-side wording of a one-tap answer; the backup guesthouse and the driver answer for themselves. */
export function replyLabelSq(option: ReplyOption, tier: Tier): { sq: string; sqHint: string } {
  if (tier === 3 && option === "driver") {
    return { sq: "E marr unë", sqHint: "Si shofer i licencuar, me çmim të caktuar" };
  }
  if (tier === 2 && option === "host") {
    return { sq: "Vij vetë", sqHint: "E merrni ju mysafirin, si bujtinë rezervë" };
  }
  if (option === "cannot") {
    return {
      sq: REPLY_LABELS.cannot.sq,
      sqHint:
        tier === LAST_TIER
          ? "Mysafiri njoftohet se nuk ka marrje"
          : "Kërkesa kalon vetë te rezerva",
    };
  }
  return REPLY_LABELS[option];
}
