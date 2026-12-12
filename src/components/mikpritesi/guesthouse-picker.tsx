import { ChevronRight, MapPin } from "lucide-react";

import heroImage from "@/assets/theth-valley.webp";
import type { Guesthouse } from "@/lib/pickup";

import { DemoBadge } from "./brand";

export function GuesthousePicker({
  guesthouses,
  onPick,
}: {
  guesthouses: Guesthouse[];
  onPick: (id: string) => void;
}) {
  return (
    <section aria-labelledby="pick-heading" className="space-y-5">
      <div className="relative isolate overflow-hidden rounded-2xl shadow-card">
        <img
          src={heroImage}
          alt="Painted view of a stone guesthouse in the Theth valley"
          width={1280}
          height={720}
          fetchPriority="high"
          className="aspect-16/9 w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-primary-deep/90 to-transparent px-4 pt-12 pb-4">
          <p className="font-display text-xl leading-snug font-semibold text-primary-foreground">
            Off the bus in Theth. Your guesthouse is still a few kilometres away.
          </p>
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">Step 1 of 2</p>
        <h1 id="pick-heading" className="mt-1 text-2xl font-semibold">
          Where are you staying?
        </h1>
        <p className="mt-1 text-muted-foreground">
          Your host organises the last kilometres. Pick your guesthouse to ask them.
        </p>
      </div>

      <ul className="space-y-3">
        {guesthouses.map((guesthouse) => (
          <li key={guesthouse.id}>
            <button
              type="button"
              onClick={() => onPick(guesthouse.id)}
              className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="min-w-0 space-y-1.5">
                <span className="block font-display text-lg leading-tight font-semibold">
                  {guesthouse.name}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {guesthouse.distanceKm} km from Theth centre bus stop
                </span>
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  Host: {guesthouse.hostName}
                  <DemoBadge />
                </span>
              </span>
              <ChevronRight className="size-6 shrink-0 text-stone" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
