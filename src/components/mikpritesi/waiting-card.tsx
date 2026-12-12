import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, Footprints, Hourglass, Loader2, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { lastFailure, responderAt, TIER_LABELS } from "@/lib/ladder";
import {
  canRemind,
  formatLek,
  langAttrs,
  minutesSince,
  REMINDER_AFTER_MINUTES,
  routeHint,
  sentAgo,
  walkingCaution,
  walkingTime,
  type PickupRequest,
} from "@/lib/pickup";
import { sendReminder } from "@/lib/pickup.functions";
import { cn } from "@/lib/utils";

import { DemoBadge } from "./brand";

/** Walking time, distance, route hint and, where it applies, the caution for long walks or big bags. */
export function WalkingRoute({ request }: { request: PickupRequest }) {
  const { guesthouse } = request;
  const caution = walkingCaution(guesthouse.distanceKm, request.luggage);
  return (
    <div className="space-y-2">
      <p className="font-display text-xl font-semibold">
        About {walkingTime(guesthouse.walkingMinutes)} on foot · {guesthouse.distanceKm} km
      </p>
      <p className="leading-relaxed">{routeHint(guesthouse.walkingHint)}</p>
      {caution && (
        <p className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 font-semibold">
          <TriangleAlert className="mt-0.5 size-5" aria-hidden="true" />
          {caution}
        </p>
      )}
    </div>
  );
}

function RemindHost({ request, now }: { request: PickupRequest; now: number }) {
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const remind = useServerFn(sendReminder);
  const mutation = useMutation({
    mutationFn: remind,
    onSuccess: async (result) => {
      if (!result.ok) setProblem(result.message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pickup-request", request.id] }),
        queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] }),
      ]);
    },
    onError: () => setProblem("The reminder could not be sent. Please try again."),
  });

  if (request.remindedAt !== null) {
    return (
      <p
        role="status"
        className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 font-medium"
      >
        <BellRing className="mt-0.5 size-5" aria-hidden="true" />
        Reminder sent to {request.guesthouse.hostName}. You can send one reminder per request.
      </p>
    );
  }
  if (!canRemind(request, now)) return null;

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="xl"
        className="w-full"
        onClick={() => {
          setProblem(null);
          mutation.mutate({ data: { id: request.id } });
        }}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <BellRing aria-hidden="true" />
        )}
        Remind my host
      </Button>
      {problem && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
        >
          {problem}
        </p>
      )}
    </div>
  );
}

export function WaitingCard({ request }: { request: PickupRequest }) {
  const now = useNow(20_000);
  const minutes = now === null ? null : minutesSince(request.createdAt, now);
  const overdue = minutes !== null && minutes >= REMINDER_AFTER_MINUTES;
  const responder = responderAt(request.tier, request);
  const host = responder.name;
  const moved = request.tier > 1;
  const failure = moved ? lastFailure(request.history) : null;

  return (
    <>
      <section
        aria-labelledby="waiting-heading"
        className="rounded-2xl border border-border bg-card p-4 shadow-card"
      >
        <div className="flex items-center gap-3">
          <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
            <Hourglass className="size-5 motion-safe:animate-pulse" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 id="waiting-heading" className="text-2xl font-semibold">
              {moved ? "Moved to the next option" : "Waiting for your host"}
            </h1>
            {minutes !== null && (
              <p className="text-sm font-medium text-muted-foreground">{sentAgo(minutes)}</p>
            )}
          </div>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
            Searching · option {request.tier} of 3
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            {TIER_LABELS[request.tier].en}
          </span>
          {moved && <DemoBadge />}
        </p>
        {failure && (
          <div className="mt-3 rounded-xl bg-demo p-3 text-demo-foreground">
            <p className="font-semibold">
              {failure.who}{" "}
              {failure.event === "withdrew" ? "can no longer come." : "can't do the pickup."} Your
              request moved on by itself.
            </p>
            {failure.note && (
              <>
                <blockquote
                  {...langAttrs(request.touristLang)}
                  className="mt-1 text-base leading-relaxed"
                >
                  “{failure.note}”
                </blockquote>
                <p className="mt-1 text-xs">Translated from Albanian</p>
              </>
            )}
          </div>
        )}
        <p className="mt-3 text-muted-foreground">
          {request.tier === 1 && `${host} at ${request.guesthouse.name} has your message.`}
          {request.tier === 2 &&
            `${host}${responder.place ? ` at ${responder.place}` : ""}, the neighbouring guesthouse, has your message now.`}
          {request.tier === 3 &&
            `${host}, a licensed local driver${request.driver ? ` with a fixed price of ${formatLek(request.driver.priceLek)}` : ""}, has your message now.`}{" "}
          This page updates by itself as soon as they answer.
        </p>
        <p className="mt-3 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
          Demo tip: switch to <strong>Host view</strong> at the top to answer as the host.
        </p>
      </section>

      <section
        aria-labelledby="plan-b-heading"
        className={cn(
          "space-y-4 rounded-2xl bg-card p-4 shadow-card",
          overdue ? "border-2 border-primary" : "border border-border",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Footprints className="size-6 shrink-0 text-primary" aria-hidden="true" />
          <h2 id="plan-b-heading" className={cn("font-semibold", overdue ? "text-2xl" : "text-lg")}>
            Plan B while you wait
          </h2>
          <DemoBadge />
        </div>
        <p className="text-muted-foreground">
          {overdue
            ? `No answer after ${REMINDER_AFTER_MINUTES} minutes. Phone signal is patchy in the valley, so ${host} may not have seen your message yet. If you would rather not wait, this is the way on foot.`
            : `If ${host} can't answer in time, this is the way to ${request.guesthouse.name} on foot.`}
        </p>
        <div
          className={cn(
            "rounded-xl p-4",
            overdue ? "bg-accent text-accent-foreground" : "bg-secondary text-secondary-foreground",
          )}
        >
          <WalkingRoute request={request} />
        </div>
        {now !== null && <RemindHost request={request} now={now} />}
      </section>
    </>
  );
}
