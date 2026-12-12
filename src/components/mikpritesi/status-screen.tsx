import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Ban,
  Banknote,
  Car,
  CheckCircle2,
  Clock,
  Footprints,
  MapPin,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { usePickupRealtime } from "@/hooks/use-pickup-realtime";
import { pickupRequestQuery } from "@/lib/pickup-queries";
import {
  arrivalParts,
  langAttrs,
  touristLang,
  priceLabel,
  REPLY_LABELS,
  type PickupRequest,
} from "@/lib/pickup";

import { DemoBadge } from "./brand";
import { CancelPickup } from "./cancel-pickup";
import { WaitingCard, WalkingRoute } from "./waiting-card";
import { ARRIVAL_CLASS, useArrivals } from "@/hooks/use-arrivals";
import { cn } from "@/lib/utils";

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
      <span className="mt-0.5 text-primary [&_svg]:size-5">{icon}</span>
      <div className="min-w-0">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="text-lg leading-snug font-semibold">{children}</dd>
      </div>
    </div>
  );
}

function HostMessage({ request, title }: { request: PickupRequest; title: string }) {
  const [showOriginal, setShowOriginal] = useState(false);
  if (!request.replyTranslation) return null;
  return (
    <div className="rounded-xl bg-secondary p-4">
      <p className="text-sm font-semibold text-secondary-foreground">{title}</p>
      <blockquote {...langAttrs(request.touristLang)} className="mt-1 text-base leading-relaxed">
        “{request.replyTranslation}”
      </blockquote>
      <p className="mt-1 text-xs text-muted-foreground">Translated from Albanian</p>
      {showOriginal && request.replySq && (
        <blockquote
          lang="sq"
          className="mt-3 border-l-2 border-stone pl-3 text-base leading-relaxed"
        >
          {request.replySq}
        </blockquote>
      )}
      <button
        type="button"
        onClick={() => setShowOriginal((value) => !value)}
        aria-expanded={showOriginal}
        className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {showOriginal ? "Hide original Albanian" : "View original Albanian"}
      </button>
    </div>
  );
}

function ConfirmationCard({ request }: { request: PickupRequest }) {
  const option = request.replyOption ?? "host";
  const price = priceLabel(option, request.priceLek);
  return (
    <section
      aria-labelledby="confirmed-heading"
      className="rounded-2xl border-2 border-primary bg-card p-5 shadow-lg"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex size-9 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="size-6 shrink-0 text-primary" aria-hidden="true" />
        </div>
        <h1 id="confirmed-heading" className="text-2xl font-semibold">
          Your pickup is confirmed
        </h1>
        <DemoBadge />
      </div>
      <dl className="mt-2 divide-y divide-border">
        <Row icon={<MapPin />} label="Meeting point">
          <span {...langAttrs(request.touristLang)} className="block">
            {request.meetingPoint}
          </span>
        </Row>
        <Row icon={<Clock />} label="Pickup time">
          {request.pickupTime}
        </Row>
        <Row icon={<UserRound />} label="Who is coming">
          {option === "host"
            ? `Your host, ${request.guesthouse.hostName}`
            : REPLY_LABELS[option].en}
          {option !== "host" && (
            <span className="block text-sm font-normal text-muted-foreground">
              Arranged by your host, {request.guesthouse.hostName}
            </span>
          )}
        </Row>
        <Row icon={<Car />} label="Vehicle">
          {request.vehicle ? (
            <span {...langAttrs(request.touristLang)} className="block">
              {request.vehicle}
            </span>
          ) : (
            <span className="text-base font-normal text-muted-foreground">
              Not specified — look for your host's message below
            </span>
          )}
        </Row>
        <Row icon={<Banknote />} label="Price">
          {price.main}
          <span className="block text-sm font-normal text-muted-foreground">{price.detail}</span>
        </Row>
      </dl>
      <HostMessage request={request} title={`Message from ${request.guesthouse.hostName}`} />
    </section>
  );
}

function FallbackCard({ request }: { request: PickupRequest }) {
  const { guesthouse } = request;
  return (
    <section
      aria-labelledby="fallback-heading"
      className="space-y-4 rounded-2xl border-2 border-stone bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Footprints className="size-7 shrink-0 text-primary" aria-hidden="true" />
        <h1 id="fallback-heading" className="text-2xl font-semibold">
          Nobody can pick you up this time
        </h1>
        <DemoBadge />
      </div>
      <p className="text-muted-foreground">
        {guesthouse.hostName} can't arrange a pickup for your arrival. Here is how to get to{" "}
        {guesthouse.name} on foot.
      </p>
      <div className="rounded-xl bg-accent p-4 text-accent-foreground">
        <WalkingRoute request={request} />
      </div>
      <HostMessage request={request} title={`${guesthouse.hostName}'s suggestion`} />
    </section>
  );
}

function CancelledCard({ request }: { request: PickupRequest }) {
  return (
    <section
      aria-labelledby="cancelled-heading"
      className="space-y-3 rounded-2xl border-2 border-stone bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Ban className="size-7 shrink-0 text-destructive" aria-hidden="true" />
        <h1 id="cancelled-heading" className="text-2xl font-semibold">
          You cancelled this pickup
        </h1>
        <DemoBadge />
      </div>
      <p className="text-muted-foreground">
        {request.guesthouse.hostName} at {request.guesthouse.name} can see that you no longer need a
        pickup{request.replyOption ? ", so nobody will drive out for you" : ""}. If your plans
        change again, send a new request.
      </p>
    </section>
  );
}

export function StatusScreen({ requestId, onReset }: { requestId: string; onReset: () => void }) {
  usePickupRealtime(requestId);
  const { data: request } = useSuspenseQuery({
    ...pickupRequestQuery(requestId),
    // Safety net for a dropped live connection while the tourist waits.
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "waiting" || status === "confirmed" ? 15_000 : false;
    },
  });

  // The host's answer landing (confirmed or declined) is highlighted for a moment.
  const answer = request?.status === "confirmed" || request?.status === "declined";
  const landed = useArrivals(request ? [request.status] : []);
  const pulse = answer && request !== null && landed.has(request.status);

  if (!request) {
    return (
      <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h1 className="text-2xl font-semibold">This request no longer exists</h1>
        <p className="text-muted-foreground">The link may be old. You can ask your host again.</p>
        <Button size="xl" variant="outline" onClick={onReset}>
          Start a new request
        </Button>
      </section>
    );
  }

  const arrival = arrivalParts(request.arrivalAt, "en");

  return (
    <div className="space-y-5" aria-live="polite">
      {request.status === "waiting" && <WaitingCard request={request} />}
      {answer && (
        <div className={cn("rounded-2xl", pulse && ARRIVAL_CLASS)}>
          {request.status === "confirmed" ? (
            <ConfirmationCard request={request} />
          ) : (
            <FallbackCard request={request} />
          )}
        </div>
      )}
      {request.status === "cancelled" && <CancelledCard request={request} />}

      <section
        aria-labelledby="message-heading"
        className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="message-heading" className="text-lg font-semibold">
            Your message to {request.guesthouse.hostName}
          </h2>
          <DemoBadge />
        </div>
        <p className="text-sm text-muted-foreground">
          {request.guesthouse.name} · {request.people} {request.people === 1 ? "person" : "people"}{" "}
          · {arrival.date}, {arrival.time} · {request.arrivalPoint}
        </p>
        <div className="rounded-xl bg-accent p-4 text-accent-foreground">
          <p className="text-xs font-semibold tracking-wide uppercase">Sent in Albanian</p>
          <p lang="sq" className="mt-1 text-base leading-relaxed">
            {request.requestSq}
          </p>
        </div>
        <div className="rounded-xl bg-secondary p-4">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Meaning in {touristLang(request.touristLang).label}
          </p>
          <p {...langAttrs(request.touristLang)} className="mt-1 text-base leading-relaxed">
            {request.requestMeaning}
          </p>
        </div>
      </section>

      {(request.status === "waiting" || request.status === "confirmed") && (
        <CancelPickup request={request} />
      )}

      <Button variant="outline" size="xl" className="w-full" onClick={onReset}>
        <RotateCcw aria-hidden="true" />
        Start a new request
      </Button>
    </div>
  );
}
