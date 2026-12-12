import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { z } from "zod";

import { DemoStage } from "@/components/mikpritesi/demo-stage";
import { HostView } from "@/components/mikpritesi/host-view";
import { TouristChat } from "@/components/mikpritesi/tourist-chat";
import { TouristView } from "@/components/mikpritesi/tourist-view";
import { ViewToggle } from "@/components/mikpritesi/view-toggle";
import {
  guesthousesQuery,
  inboxQuery,
  isRequestId,
  pickupRequestQuery,
} from "@/lib/pickup-queries";
import { viewOf } from "@/lib/pickup";

const searchSchema = z.object({
  view: z.string().default("tourist").catch("tourist"),
  request: z.string().optional(),
});

const title = "Mikpritësi — Your host gets you there";
const description =
  "Arriving by bus in Theth? Ask your guesthouse host to organise the last kilometres: their own pickup, a licensed local driver, or a neighbour already making the trip.";

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ view: search.view, request: search.request }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(guesthousesQuery),
      isRequestId(deps.request)
        ? context.queryClient.ensureQueryData(pickupRequestQuery(deps.request))
        : null,
      viewOf(deps.view) === "tourist" ? null : context.queryClient.ensureQueryData(inboxQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: IndexError,
  notFoundComponent: IndexNotFound,
});

function Index() {
  const { view, request } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: guesthouses } = useSuspenseQuery(guesthousesQuery);
  const mode = viewOf(view);

  const tourist = (
    <TouristView
      guesthouses={guesthouses}
      requestId={request}
      onCreated={(id) => {
        void navigate({ to: ".", search: (prev) => ({ ...prev, request: id }) });
      }}
      onReset={() => {
        void navigate({ to: ".", search: (prev) => ({ view: prev.view }) });
      }}
    />
  );
  const host = <HostView guesthouses={guesthouses} />;

  const showChat = mode === "tourist" || mode === "demo";

  return (
    <>
      <ViewToggle view={mode} />
      {mode === "demo" ? (
        <DemoStage tourist={tourist} host={host} />
      ) : (
        <main className="mx-auto max-w-xl px-4 py-8">{mode === "host" ? host : tourist}</main>
      )}
      {showChat && (
        <TouristChat
          guesthouses={guesthouses}
          hasActiveRequest={isRequestId(request)}
          requestStatus={isRequestId(request) ? "active" : undefined}
        />
      )}
    </>
  );
}

function IndexError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-secondary">
        <span className="font-display text-2xl text-muted-foreground" aria-hidden="true">!</span>
      </div>
      <h1 className="text-2xl font-semibold">Mikpritësi didn't load</h1>
      <p className="mt-2 text-muted-foreground">Check your connection and try again.</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="mt-8 inline-flex min-h-14 items-center rounded-xl bg-primary px-8 text-base font-semibold text-primary-foreground shadow-md transition-all duration-200 hover:bg-primary-deep hover:shadow-lg"
      >
        Try again
      </button>
    </main>
  );
}

function IndexNotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-12 text-center">
      <h1 className="text-2xl font-semibold">Nothing here</h1>
      <Link
        to="/"
        className="mt-4 inline-block font-medium text-primary underline underline-offset-4"
      >
        Back to Mikpritësi
      </Link>
    </main>
  );
}
