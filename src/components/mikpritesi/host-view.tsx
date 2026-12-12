import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Ban,
  BellRing,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Forward,
  Inbox,
  TriangleAlert,
  Languages,
  MapPin,
  Users,
} from "lucide-react";

import { ARRIVAL_CLASS, useArrivals } from "@/hooks/use-arrivals";
import { useHostFilter } from "@/hooks/use-host-filter";
import { usePickupRealtime } from "@/hooks/use-pickup-realtime";
import { inboxQuery } from "@/lib/pickup-queries";
import {
  DRIVER_INBOX,
  inboxesOf,
  lastFailure,
  responderAt,
  TIER_LABELS,
  type Responder,
} from "@/lib/ladder";
import {
  arrivalParts,
  formatLek,
  guestSpeaksSq,
  REPLY_LABELS,
  type Guesthouse,
  type PickupRequest,
} from "@/lib/pickup";
import { cn } from "@/lib/utils";

import { DemoBadge } from "./brand";
import { hostArrivalPoint, ReplyForm } from "./reply-form";
import { WithdrawPickup } from "./withdraw-pickup";

function CancelledNotice({ request }: { request: PickupRequest }) {
  const hadConfirmed = request.replyOption !== null && request.replyOption !== "cannot";
  return (
    <div
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl p-4",
        hadConfirmed
          ? "border-2 border-destructive bg-destructive/10"
          : "bg-secondary text-secondary-foreground",
      )}
    >
      <Ban className={cn("size-7", hadConfirmed && "text-destructive")} aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        <p className={cn("text-xl font-bold", hadConfirmed && "text-destructive")}>
          Mysafiri e anuloi
        </p>
        {hadConfirmed && request.replyOption ? (
          <>
            <p className="text-xl font-bold">Mos dilni për ta marrë.</p>
            <p className="text-lg">
              Ju kishit konfirmuar: {REPLY_LABELS[request.replyOption].sq}
              {request.pickupTime ? `, ora ${request.pickupTime}` : ""}.
            </p>
          </>
        ) : (
          <p className="text-lg">Nuk keni nevojë të përgjigjeni.</p>
        )}
      </div>
    </div>
  );
}

function responderName(responder: Responder): string {
  return responder.place ? `${responder.name} (${responder.place})` : responder.name;
}

/** What the card shows below the guest's message, depending on the state and on who is looking. */
function CardState({ request, canAct }: { request: PickupRequest; canAct: boolean }) {
  const responder = responderAt(request.tier, request);
  if (request.status === "cancelled") return <CancelledNotice request={request} />;
  if (request.status === "unconfirmed") {
    return (
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border-2 border-destructive bg-destructive/10 p-4">
        <TriangleAlert className="size-7 text-destructive" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="text-xl font-bold text-destructive">Asnjë nuk mundi</p>
          <p className="text-lg">
            Mysafiri e di që nuk ka marrje të konfirmuar dhe sheh rrugën në këmbë.
          </p>
        </div>
      </div>
    );
  }
  if (!canAct && (request.status === "waiting" || request.status === "confirmed")) {
    return (
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-secondary p-4 text-secondary-foreground">
        <Forward className="size-6" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="text-lg font-bold">
            {request.status === "confirmed" ? "E mori përsipër" : "Kaloi te"}:{" "}
            {responderName(responder)}
          </p>
          <p>
            {request.status === "confirmed" && request.pickupTime
              ? `Ora ${request.pickupTime}. `
              : ""}
            Nuk keni nevojë të bëni asgjë.
          </p>
        </div>
      </div>
    );
  }
  // A new step gets a fresh form: the next responder must not inherit the last one's answer.
  if (request.status === "waiting") return <ReplyForm key={request.tier} request={request} />;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-accent p-4 text-accent-foreground">
        <CheckCircle2 className="size-6" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="text-lg font-bold">
            U përgjigjët: {request.replyOption ? REPLY_LABELS[request.replyOption].sq : ""}
          </p>
          {request.pickupTime && (
            <p>
              Ora {request.pickupTime}
              {request.priceLek === null ? "" : ` · ${formatLek(request.priceLek)}`}
            </p>
          )}
          {request.replySq && <p className="leading-relaxed">“{request.replySq}”</p>}
        </div>
      </div>
      {request.status === "confirmed" && <WithdrawPickup request={request} />}
    </div>
  );
}

function RequestCard({
  request,
  fresh,
  canAct,
}: {
  request: PickupRequest;
  fresh: boolean;
  canAct: boolean;
}) {
  const arrival = arrivalParts(request.arrivalAt, "sq");
  const waiting = request.status === "waiting";
  const responder = responderAt(request.tier, request);
  const failure = request.tier > 1 ? lastFailure(request.history) : null;
  return (
    <li
      className={cn(
        "space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card",
        fresh && ARRIVAL_CLASS,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xl font-semibold">{request.guesthouse.name}</h3>
        <DemoBadge lang="sq" />
        {waiting && request.remindedAt !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive px-3 py-1 text-sm font-bold text-destructive-foreground">
            <BellRing className="size-4" aria-hidden="true" />
            Kujtesë
          </span>
        )}
      </div>

      <p className="flex flex-wrap items-center gap-2 text-base">
        <span className="rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground">
          Shkalla {request.tier} nga 3
        </span>
        <span>
          {TIER_LABELS[request.tier].sq}: <strong>{responderName(responder)}</strong>
        </span>
        {request.tier > 1 && <DemoBadge lang="sq" />}
      </p>

      {waiting && canAct && failure && (
        <div className="rounded-xl bg-demo p-3 text-lg text-demo-foreground">
          <p className="font-semibold">
            Kjo kërkesë erdhi te ju si rezervë: {failure.who}{" "}
            {failure.event === "withdrew" ? "nuk mund të vijë më" : "nuk mundi"}.
          </p>
          {failure.note_sq && <p className="mt-1">“{failure.note_sq}”</p>}
        </div>
      )}

      {waiting && request.remindedAt !== null && (
        <p className="rounded-xl bg-destructive/10 p-3 text-lg font-semibold text-destructive">
          Mysafiri po pret ende përgjigjen tuaj.
        </p>
      )}

      <ul className="grid gap-2 text-lg">
        <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <CalendarClock className="size-6 text-primary" aria-hidden="true" />
          <span>
            {arrival.date}, ora <strong>{arrival.time}</strong>
          </span>
        </li>
        <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <MapPin className="size-6 text-primary" aria-hidden="true" />
          <span>{hostArrivalPoint(request.arrivalPoint)}</span>
        </li>
        <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <Users className="size-6 text-primary" aria-hidden="true" />
          <span>
            {request.people} {request.people === 1 ? "person" : "persona"}
          </span>
        </li>
        <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <Briefcase className="size-6 text-primary" aria-hidden="true" />
          <span>{request.luggage === "large" ? "Valixhe të mëdha" : "Çanta të vogla"}</span>
        </li>
        <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <Languages className="size-6 text-primary" aria-hidden="true" />
          <span>{guestSpeaksSq(request.touristLang)}</span>
        </li>
      </ul>

      <div className="rounded-xl bg-secondary p-4">
        <p className="text-sm font-semibold text-muted-foreground">Mesazhi i mysafirit</p>
        <p className="mt-1 text-lg leading-relaxed">{request.requestSq}</p>
      </div>

      <CardState request={request} canAct={canAct} />
    </li>
  );
}

export function HostView({ guesthouses }: { guesthouses: Guesthouse[] }) {
  usePickupRealtime(null);
  const [inbox, setInbox] = useHostFilter([...guesthouses.map((item) => item.id), DRIVER_INBOX]);
  const { data } = useSuspenseQuery(inboxQuery);
  // A request that lands, or moves to the next step, while the inbox is open is highlighted.
  const fresh = useArrivals(data.map((request) => `${request.id}:${request.tier}`));

  // Each inbox shows its own requests plus those that reached it as a backup; only the one
  // whose turn it is can answer. "Të gjitha" answers as whoever's turn it is.
  const cards = data
    .filter((request) => inbox === null || inboxesOf(request.tier, request).includes(inbox))
    .map((request) => ({
      request,
      canAct: inbox === null || responderAt(request.tier, request).inbox === inbox,
    }));
  const waiting = cards.filter((card) => card.request.status === "waiting" && card.canAct);
  const answered = cards.filter((card) => !(card.request.status === "waiting" && card.canAct));
  const filters = [
    { id: null, name: "Të gjitha" },
    ...guesthouses,
    { id: DRIVER_INBOX, name: "Shoferi i licencuar" },
  ];

  return (
    <div lang="sq" className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Kërkesat e mysafirëve</h1>
        <p className="mt-1 text-lg text-muted-foreground">
          Lexoni kërkesën dhe përgjigjuni me një prekje.
        </p>
      </div>

      <div className="space-y-2">
        <p id="host-filter" className="flex flex-wrap items-center gap-2 text-base font-medium">
          Bujtina juaj <DemoBadge lang="sq" />
        </p>
        <div role="group" aria-labelledby="host-filter" className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id ?? "all"}
              type="button"
              aria-pressed={inbox === item.id}
              onClick={() => setInbox(item.id)}
              className={cn(
                "min-h-12 rounded-full border-2 px-4 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                inbox === item.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:border-stone",
              )}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <section aria-labelledby="waiting-requests" className="space-y-3">
        <h2 id="waiting-requests" className="text-2xl font-semibold">
          Në pritje ({waiting.length})
        </h2>
        {waiting.length === 0 ? (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-dashed border-stone bg-card p-5">
            <Inbox className="size-8 text-stone" aria-hidden="true" />
            <p className="text-lg text-muted-foreground">
              Nuk ka kërkesa të reja. Kur një mysafir t'ju shkruajë, kërkesa shfaqet këtu.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {waiting.map(({ request, canAct }) => (
              <RequestCard
                key={request.id}
                request={request}
                canAct={canAct}
                fresh={fresh.has(`${request.id}:${request.tier}`)}
              />
            ))}
          </ul>
        )}
      </section>

      {answered.length > 0 && (
        <section aria-labelledby="answered-requests" className="space-y-3">
          <h2 id="answered-requests" className="text-2xl font-semibold">
            Të përgjigjura ({answered.length})
          </h2>
          <ul className="space-y-4">
            {answered.map(({ request, canAct }) => (
              <RequestCard
                key={request.id}
                request={request}
                canAct={canAct}
                fresh={fresh.has(`${request.id}:${request.tier}`)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
