import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Banknote,
  Car,
  CheckCircle2,
  Clock,
  Footprints,
  Hourglass,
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
  priceLabel,
  REPLY_LABELS,
  walkingTime,
  type PickupRequest,
} from "@/lib/pickup";

import { DemoBadge } from "./brand";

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
  if (!request.replyEn) return null;
  return (
    <div className="rounded-xl bg-secondary p-4">
      <p className="text-sm font-semibold text-secondary-foreground">{title}</p>
      <blockquote className="mt-1 text-base leading-relaxed">“{request.replyEn}”</blockquote>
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
      className="rounded-2xl border-2 border-primary bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-2">
        <CheckCircle2 className="size-7 shrink-0 text-primary" aria-hidden="true" />
        <h1 id="confirmed-heading" className="text-2xl font-semibold">
          Your pickup is confirmed
        </h1>
        <DemoBadge />
      </div>
      <dl className="mt-2 divide-y divide-border">
        <Row icon={<MapPin />} label="Meeting point">
          {request.meetingPoint}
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
          {request.vehicle ?? (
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
        <p className="font-display text-xl font-semibold">
          About {walkingTime(guesthouse.walkingMinutes)} on foot · {guesthouse.distanceKm} km
        </p>
        <p className="mt-1 leading-relaxed">{guesthouse.walkingHint}</p>
      </div>
      <HostMessage request={request} title={`${guesthouse.hostName}'s suggestion`} />
    </section>
  );
}

function WaitingCard({ request }: { request: PickupRequest }) {
  return (
    <section
      aria-labelledby="waiting-heading"
      className="rounded-2xl border border-border bg-card p-4 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
          <Hourglass className="size-5 motion-safe:animate-pulse" aria-hidden="true" />
        </span>
        <h1 id="waiting-heading" className="text-2xl font-semibold">
          Waiting for your host
        </h1>
      </div>
      <p className="mt-3 text-muted-foreground">
        {request.guesthouse.hostName} at {request.guesthouse.name} has your message. This page
        updates by itself as soon as they answer.
      </p>
      <p className="mt-3 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
        Demo tip: switch to <strong>Host view</strong> at the top to answer as the host.
      </p>
    </section>
  );
}

export function StatusScreen({ requestId, onReset }: { requestId: string; onReset: () => void }) {
  usePickupRealtime(requestId);
  const { data: request } = useSuspenseQuery({
    ...pickupRequestQuery(requestId),
    // Safety net for a dropped live connection while the tourist waits.
    refetchInterval: (query) => (query.state.data?.status === "waiting" ? 15_000 : false),
  });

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
      {request.status === "confirmed" && <ConfirmationCard request={request} />}
      {request.status === "declined" && <FallbackCard request={request} />}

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
            English meaning
          </p>
          <p className="mt-1 text-base leading-relaxed">{request.requestEn}</p>
        </div>
      </section>

      <Button variant="outline" size="xl" className="w-full" onClick={onReset}>
        <RotateCcw aria-hidden="true" />
        Start a new request
      </Button>
    </div>
  );
}
