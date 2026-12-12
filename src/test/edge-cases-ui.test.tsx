import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/pickup.functions", () => ({
  askHost: vi.fn(),
  sendHostReply: vi.fn(),
  sendReminder: vi.fn(),
  transcribeVoice: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));

import { DemoStage } from "@/components/mikpritesi/demo-stage";
import { ReplyForm } from "@/components/mikpritesi/reply-form";
import { RequestForm } from "@/components/mikpritesi/request-form";
import { WaitingCard } from "@/components/mikpritesi/waiting-card";
import { askHost, sendHostReply } from "@/lib/pickup.functions";
import type { Guesthouse, PickupRequest } from "@/lib/pickup";

// Issue #9 (edge-case checklist) UI items that run without a live server or AI.

const guesthouse: Guesthouse = {
  id: "a0000000-0000-4000-8000-000000000001",
  name: "Bujtina Ura e Gurit",
  hostName: "Pjetër",
  distanceKm: 8,
  walkingMinutes: 125,
  walkingHint: "Follow the main path along the river to the village.",
  backupId: "a0000000-0000-4000-8000-000000000002",
};

function makeRequest(patch: Partial<PickupRequest> = {}): PickupRequest {
  return {
    id: "a0000000-0000-4000-8000-000000000003",
    guesthouse,
    arrivalPoint: "Theth centre bus stop",
    arrivalAt: "2027-01-10T14:30:00",
    people: 2,
    luggage: "small",
    note: "",
    touristLang: "en",
    requestSq: "Përshëndetje, mbërrijmë në orën 14:30.",
    requestMeaning: "Hello, we arrive at 14:30.",
    status: "waiting",
    replyOption: null,
    meetingPoint: null,
    pickupTime: null,
    vehicle: null,
    priceLek: null,
    replySq: null,
    replyTranslation: null,
    createdAt: new Date().toISOString(),
    remindedAt: null,
    cancelledAt: null,
    tier: 1,
    history: [],
    backup: null,
    driver: null,
    ...patch,
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("tourist form limits", () => {
  it("stops the people buttons at 1 and at 20", () => {
    vi.mocked(askHost).mockImplementation(() => new Promise(() => {}));
    render(
      <RequestForm guesthouse={guesthouse} lang="en" onBack={() => {}} onCreated={() => {}} />,
      { wrapper },
    );
    const fewer = screen.getByRole("button", { name: "One person fewer" });
    const more = screen.getByRole("button", { name: "One person more" });
    expect(screen.getByText("2 people")).toBeInTheDocument();

    fireEvent.click(fewer);
    expect(screen.getByText("1 person")).toBeInTheDocument();
    expect(fewer).toBeDisabled();

    for (let count = 0; count < 19; count += 1) fireEvent.click(more);
    expect(screen.getByText("20 people")).toBeInTheDocument();
    expect(more).toBeDisabled();
  });

  it("creates only one request on a fast double submit", async () => {
    vi.mocked(askHost).mockImplementation(() => new Promise(() => {}));
    const { container } = render(
      <RequestForm guesthouse={guesthouse} lang="en" onBack={() => {}} onCreated={() => {}} />,
      { wrapper },
    );
    const form = container.querySelector("form");
    expect(form).not.toBeNull();
    if (form) {
      fireEvent.submit(form);
      fireEvent.submit(form);
    }
    await waitFor(() => expect(vi.mocked(askHost)).toHaveBeenCalledTimes(1));
  });
});

describe("host reply early pickup warning", () => {
  it("warns first, resets when the time changes, and sends only on the second tap", async () => {
    vi.mocked(sendHostReply).mockResolvedValue({ ok: true, id: guesthouse.id });
    const { container } = render(<ReplyForm request={makeRequest()} />, { wrapper });
    fireEvent.click(screen.getByRole("button", { name: /Vij vetë/ }));

    const form = container.querySelector("form");
    const time = screen.getByLabelText("Ora");
    const warning = /Ora e marrjes është para mbërritjes/;

    fireEvent.change(time, { target: { value: "09:00" } });
    if (form) fireEvent.submit(form);
    expect(await screen.findByText(warning)).toBeInTheDocument();
    expect(vi.mocked(sendHostReply)).not.toHaveBeenCalled();

    // Changing the time resets the warning, so the next submit warns again instead of sending.
    fireEvent.change(time, { target: { value: "10:00" } });
    expect(screen.queryByText(warning)).toBeNull();
    if (form) fireEvent.submit(form);
    expect(await screen.findByText(warning)).toBeInTheDocument();
    expect(vi.mocked(sendHostReply)).not.toHaveBeenCalled();

    // A second tap without changing anything sends.
    if (form) fireEvent.submit(form);
    await waitFor(() => expect(vi.mocked(sendHostReply)).toHaveBeenCalledTimes(1));
  });
});

describe("waiting screen", () => {
  it("shows sent just now, the Plan B card with the dark caution, and no reminder yet", () => {
    render(<WaitingCard request={makeRequest()} />, { wrapper });
    expect(screen.getByText("Sent just now")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Plan B while you wait" })).toBeInTheDocument();
    expect(screen.getByText("Not advised after dark or with large luggage.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remind my host/ })).toBeNull();
  });
});

describe("demo mode frames", () => {
  it("hides the host frame below 1200px so the page falls back to one view", () => {
    const { container } = render(
      <DemoStage tourist={<p>tourist side</p>} host={<p>host side</p>} />,
    );
    const hostFrame = container.querySelector('[data-phone-frame="host"]');
    const hostSection = hostFrame?.closest("section");
    expect(hostSection?.className).toContain("hidden");
    expect(hostSection?.className).toContain("min-[1200px]:block");
    const touristSection = container
      .querySelector('[data-phone-frame="tourist"]')
      ?.closest("section");
    expect(touristSection?.className).not.toContain("hidden");
  });
});
