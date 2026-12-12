import { z } from "zod";

export const REPLY_OPTIONS = ["host", "driver", "neighbour", "cannot"] as const;
export const replyOptionSchema = z.enum(REPLY_OPTIONS);
export type ReplyOption = z.infer<typeof replyOptionSchema>;

export const luggageSchema = z.enum(["small", "large"]);
export type Luggage = z.infer<typeof luggageSchema>;

export const statusSchema = z.enum(["waiting", "confirmed", "declined"]);
export type RequestStatus = z.infer<typeof statusSchema>;

export const DEFAULT_ARRIVAL_POINT = "Theth centre bus stop";

export interface Guesthouse {
  id: string;
  name: string;
  hostName: string;
  distanceKm: number;
  walkingMinutes: number;
  walkingHint: string;
}

export interface PickupRequest {
  id: string;
  guesthouse: Guesthouse;
  arrivalPoint: string;
  arrivalAt: string;
  people: number;
  luggage: Luggage;
  note: string;
  requestSq: string;
  requestEn: string;
  status: RequestStatus;
  replyOption: ReplyOption | null;
  meetingPoint: string | null;
  pickupTime: string | null;
  vehicle: string | null;
  priceLek: number | null;
  replySq: string | null;
  replyEn: string | null;
  createdAt: string;
}

export const createRequestSchema = z.object({
  guesthouseId: z.uuid(),
  arrivalPoint: z.string().trim().min(2).max(120),
  arrivalAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  people: z.number().int().min(1).max(20),
  luggage: luggageSchema,
  note: z.string().trim().max(500),
});
export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const replySchema = z
  .object({
    requestId: z.uuid(),
    option: replyOptionSchema,
    meetingPoint: z.string().trim().max(120),
    pickupTime: z.string().trim().max(5),
    vehicle: z.string().trim().max(60),
    priceLek: z.number().int().min(0).max(1_000_000).nullable(),
    replySq: z.string().trim().max(600),
  })
  .refine(
    (value) =>
      value.option === "cannot" ||
      (value.meetingPoint.length >= 2 && /^\d{2}:\d{2}$/.test(value.pickupTime)),
    { message: "A pickup needs a meeting point and a time." },
  );
export type ReplyInput = z.infer<typeof replySchema>;

export type ActionResult = { ok: true; id: string } | { ok: false; message: string };

/** Host-side (Albanian) labels and tourist-side (English) meaning for each one-tap reply. */
export const REPLY_LABELS: Record<ReplyOption, { sq: string; sqHint: string; en: string }> = {
  host: { sq: "Vij vetë", sqHint: "Ju e merrni mysafirin", en: "Your host" },
  driver: {
    sq: "Dërgoj shofer të licencuar",
    sqHint: "Shofer ose furgon me licencë",
    en: "A licensed local driver",
  },
  neighbour: {
    sq: "Fqinji po shkon atje",
    sqHint: "Vetëm ndarje shpenzimesh, aty ku lejohet",
    en: "A neighbour already making the trip",
  },
  cannot: { sq: "Nuk mundem", sqHint: "Jepni një këshillë për rrugën", en: "Nobody can come" },
};

export function formatLek(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")} ALL`;
}

/**
 * What the tourist sees in the price row. A neighbour's trip is never a fare:
 * it is always shown as cost-sharing, with the amount only as a share of costs.
 */
export function priceLabel(
  option: ReplyOption,
  priceLek: number | null,
): { main: string; detail: string } {
  switch (option) {
    case "neighbour":
      return {
        main: "Cost-sharing, where permitted",
        detail:
          priceLek === null
            ? "Only the trip's costs are shared. Ask your host what your share is."
            : `Your share of the trip's costs: about ${formatLek(priceLek)}.`,
      };
    case "driver":
      return priceLek === null
        ? { main: "Price to confirm", detail: "Ask your host what the licensed driver charges." }
        : { main: formatLek(priceLek), detail: "Paid to the licensed driver." };
    case "host":
      return priceLek === null
        ? { main: "Included", detail: "Your host is not charging for this pickup." }
        : { main: formatLek(priceLek), detail: "Agreed with your host." };
    case "cannot":
      return { main: "No pickup", detail: "" };
  }
}

/** Albanian sentence used when the host taps an option without writing anything. */
export function defaultReplySq(option: ReplyOption, meetingPoint: string, time: string): string {
  switch (option) {
    case "host":
      return `Po vij vetë t'ju marr. Takohemi te ${meetingPoint} në orën ${time}.`;
    case "driver":
      return `Do t'ju dërgoj një shofer të licencuar. Ju pret te ${meetingPoint} në orën ${time}.`;
    case "neighbour":
      return `Fqinji im po shkon atje dhe ju merr me vete. Ju pret te ${meetingPoint} në orën ${time}. Ndahen vetëm shpenzimet.`;
    case "cannot":
      return "Më vjen keq, këtë herë nuk mundem t'ju marr.";
  }
}

const DAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  sq: ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"],
};
const MONTHS = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  sq: [
    "janar",
    "shkurt",
    "mars",
    "prill",
    "maj",
    "qershor",
    "korrik",
    "gusht",
    "shtator",
    "tetor",
    "nëntor",
    "dhjetor",
  ],
};

/** Splits a local "YYYY-MM-DDTHH:MM[:SS]" timestamp without any time-zone conversion. */
export function arrivalParts(arrivalAt: string, lang: "en" | "sq"): { date: string; time: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(arrivalAt);
  if (!match) return { date: arrivalAt, time: "" };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const weekday = DAYS[lang][new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? "";
  const monthName = MONTHS[lang][month - 1] ?? "";
  return { date: `${weekday}, ${day} ${monthName}`, time: `${match[4]}:${match[5]}` };
}

export function walkingTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
