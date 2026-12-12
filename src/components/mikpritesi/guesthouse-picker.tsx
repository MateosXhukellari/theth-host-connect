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
      <div className="relative isolate overflow-hidden rounded-2xl shadow-lg">
        <img
          src={heroImage}
          alt="Painted view of a stone guesthouse in the Theth valley"
          width={1280}
          height={720}
          fetchPriority="high"
          className="aspect-[16/9] w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-primary-deep/90 via-primary-deep/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-5">
          <p className="font-display text-xl leading-snug font-semibold text-primary-foreground drop-shadow-sm">
            Off the bus in Theth. Your guesthouse is still a few kilometres away.
          </p>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            1
          </span>
          <div className="h-0.5 flex-1 rounded-full bg-primary/20" />
          <span className="text-xs font-medium text-muted-foreground">Step 1 of 2</span>
        </div>
        <h1 id="pick-heading" className="text-2xl font-semibold">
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
              className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-all duration-200 hover:border-primary/60 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.99]"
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
              <ChevronRight className="size-6 shrink-0 text-stone transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
