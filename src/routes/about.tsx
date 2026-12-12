import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Car, Handshake, MessageCircle, UserCheck } from "lucide-react";
import type { ReactNode } from "react";

import { DemoBadge } from "@/components/mikpritesi/brand";
import { ResetDemo } from "@/components/mikpritesi/reset-demo";

const title = "About the pilot — Mikpritësi";
const description =
  "Mikpritësi helps guesthouse hosts in Theth meet their guests at the bus stop. A buildathon demo, with a small pilot planned for next season.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

function Option({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-card p-5 shadow-card transition-shadow duration-200 hover:shadow-lg">
      <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-primary [&_svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-1 leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}

function About() {
  return (
    <main className="mx-auto max-w-xl space-y-10 px-4 py-8">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the demo
      </Link>

      <section className="space-y-3">
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">About / Pilot</p>
        <h1 className="text-3xl font-semibold">The last kilometres, organised by your host</h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          A traveller steps off the bus in Theth. The guesthouse is several kilometres up the
          valley, there is no taxi, and they don't know who to call. Their host does. Mikpritësi
          lets the guest ask in their own language and the host answer in Albanian, with one tap.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">What a host can offer</h2>
        <ul className="space-y-3">
          <Option icon={<UserCheck />} title="The host's own pickup">
            The host comes to the bus stop, as many already do for guests who manage to reach them.
          </Option>
          <Option icon={<Car />} title="A licensed local driver or furgon">
            The host calls a licensed driver they know and passes on the meeting point and price.
          </Option>
          <Option icon={<Handshake />} title="A neighbour already making the trip">
            Someone the host knows is going that way anyway. Cost-sharing only, where permitted.
          </Option>
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl bg-secondary p-5">
        <h2 className="text-2xl font-semibold">What this is not</h2>
        <p className="leading-relaxed">
          This is not ride-hailing for villages, and not paid rides by strangers. Nobody is matched
          with a driver they don't know: the host, who the guest has already booked with, decides
          who comes.
        </p>
        <p lang="sq" className="font-display text-lg leading-snug">
          Nuk po ndërtojmë një Uber për fshatin. Po e ndihmojmë mikpritësin ta presë mysafirin që në
          ndalesën e autobusit.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Where AI helps</h2>
        <ul className="space-y-3">
          <Option icon={<MessageCircle />} title="Travel concierge">
            A chat-based guide that knows Theth — trails, bus schedules, what to pack, how the
            pickup works. Tap the chat bubble on the main screen to try it.
          </Option>
          <li className="rounded-2xl border border-border bg-card p-4">
            <p className="leading-relaxed text-muted-foreground">
              AI also writes the guest's pickup request as a short, polite message in Albanian, and
              translates the host's reply back. The host's words stay the host's: translated, not
              rewritten.
            </p>
          </li>
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl border-2 border-primary bg-card p-5 shadow-card">
        <h2 className="text-2xl font-semibold">Next step: a small pilot</h2>
        <p className="leading-relaxed">
          Next season we want to test this with a few guesthouses in Theth: real hosts, real
          arrivals at the centre bus stop, and a look at what local rules allow for each option.
        </p>
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold">About the data</h2>
          <DemoBadge />
        </div>
        <p className="leading-relaxed text-muted-foreground">
          This was built in one day for an AI buildathon on rural tourism in Albania. The five
          guesthouses, their hosts, distances, walking times and every price are made up. There is
          no sign-in, so anyone with the link can see and answer the demo requests.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl bg-secondary p-5">
        <h2 className="text-xl font-semibold">Demo limitations</h2>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed">
          <li>
            There is no login. Anyone with the link can use both the tourist and the host view.
          </li>
          <li>
            All data is fictional, and every request, including the tourist's note, is visible to
            anyone with the link.
          </li>
          <li>
            A real pilot would add host accounts and private requests, so only a guest and their own
            host can see a request.
          </li>
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="text-xl font-semibold">Before the pitch</h2>
        <p className="leading-relaxed text-muted-foreground">
          Clear the test requests so the host inbox starts empty. The five demo guesthouses stay.
          You need the demo passcode.
        </p>
        <ResetDemo variant="button" />
      </section>
    </main>
  );
}
