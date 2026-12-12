import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Ban,
  BellRing,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Inbox,
  Languages,
  MapPin,
  Users,
} from "lucide-react";

import { ARRIVAL_CLASS, useArrivals } from "@/hooks/use-arrivals";
import { useHostFilter } from "@/hooks/use-host-filter";
import { usePickupRealtime } from "@/hooks/use-pickup-realtime";
import { inboxQuery } from "@/lib/pickup-queries";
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

function RequestCard({ request, fresh }: { request: PickupRequest; fresh: boolean }) {
  const arrival = arrivalParts(request.arrivalAt, "sq");
  const waiting = request.status === "waiting";
  return (
    <li
      className={cn(
        "space-y-4 rounded-2xl border border-border bg-card p-5 shadow-card transition-shadow duration-200 hover:shadow-lg",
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

      {waiting ? (
        <ReplyForm request={request} />
      ) : request.status === "cancelled" ? (
        <CancelledNotice request={request} />
      ) : (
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
      )}
    </li>
  );
}

export function HostView({ guesthouses }: { guesthouses: Guesthouse[] }) {
  usePickupRealtime(null);
  const [guesthouseId, setGuesthouseId] = useHostFilter(guesthouses.map((item) => item.id));
  const { data } = useSuspenseQuery(inboxQuery);
  // A request that lands while the inbox is open is highlighted for a moment.
  const fresh = useArrivals(data.map((request) => request.id));

  const requests = data.filter(
    (request) => guesthouseId === null || request.guesthouse.id === guesthouseId,
  );
  const waiting = requests.filter((request) => request.status === "waiting");
  const answered = requests.filter((request) => request.status !== "waiting");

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
          {[{ id: null, name: "Të gjitha" }, ...guesthouses].map((item) => (
            <button
              key={item.id ?? "all"}
              type="button"
              aria-pressed={guesthouseId === item.id}
              onClick={() => setGuesthouseId(item.id)}
              className={cn(
                "min-h-12 rounded-full border-2 px-4 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                guesthouseId === item.id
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
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border-2 border-dashed border-stone/40 bg-card/60 p-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-secondary">
              <Inbox className="size-6 text-stone" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-medium text-foreground">Asnjë kërkesë e re</p>
              <p className="mt-0.5 text-base text-muted-foreground">
                Kur një mysafir t'ju shkruajë, kërkesa shfaqet këtu.
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-4">
            {waiting.map((request) => (
              <RequestCard key={request.id} request={request} fresh={fresh.has(request.id)} />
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
            {answered.map((request) => (
              <RequestCard key={request.id} request={request} fresh={fresh.has(request.id)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
