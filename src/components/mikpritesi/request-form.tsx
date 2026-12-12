import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2, Minus, Plus, Send } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  arrivalProblem,
  DEFAULT_ARRIVAL_POINT,
  latestArrival,
  shiftDate,
  tiraneNow,
  touristLang,
  type Guesthouse,
  type Luggage,
  type TouristLang,
} from "@/lib/pickup";
import { askHost } from "@/lib/pickup.functions";
import { cn } from "@/lib/utils";

import { DemoBadge } from "./brand";

const LUGGAGE: { value: Luggage; label: string; hint: string }[] = [
  { value: "small", label: "Small", hint: "Backpacks, day bags" },
  { value: "large", label: "Large", hint: "Suitcases, big rucksacks" },
];

export function RequestForm({
  guesthouse,
  lang,
  onBack,
  onCreated,
}: {
  guesthouse: Guesthouse;
  lang: TouristLang;
  onBack: () => void;
  onCreated: (id: string) => void;
}) {
  const ids = useId();
  const [arrivalPoint, setArrivalPoint] = useState(DEFAULT_ARRIVAL_POINT);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("14:30");
  const [people, setPeople] = useState(2);
  const [luggage, setLuggage] = useState<Luggage>("small");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<{ min: string; max: string } | null>(null);

  // The clock is read after mount so the server and the browser render the same form.
  useEffect(() => {
    const today = tiraneNow(new Date()).slice(0, 10);
    setDateRange({ min: today, max: latestArrival(today) });
    setDate((current) => (current === "" ? shiftDate(today, 1) : current));
  }, []);

  // Set synchronously on the first valid submit: the button's `disabled` only lands on the
  // next render, so a fast double-click could otherwise create two requests.
  const submitting = useRef(false);

  const ask = useServerFn(askHost);
  const mutation = useMutation({
    mutationFn: ask,
    onSuccess: (result) => {
      if (result.ok) {
        onCreated(result.id);
      } else {
        submitting.current = false;
        setProblem(result.message);
      }
    },
    onError: () => {
      submitting.current = false;
      setProblem("Something went wrong. Nothing was sent — please try again.");
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    setProblem(null);
    if (arrivalPoint.trim().length < 2 || date === "" || time === "") {
      setProblem("Please fill in where and when you arrive.");
      return;
    }
    const arrivalIssue = arrivalProblem(`${date}T${time}`, new Date());
    if (arrivalIssue) {
      setProblem(arrivalIssue);
      return;
    }
    submitting.current = true;
    mutation.mutate({
      data: {
        guesthouseId: guesthouse.id,
        arrivalPoint: arrivalPoint.trim(),
        arrivalAt: `${date}T${time}`,
        people,
        luggage,
        note: note.trim(),
        touristLang: lang,
      },
    });
  }

  return (
    <section aria-labelledby="form-heading" className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 rounded-full pr-3 text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Choose another guesthouse
      </button>

      <div>
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">Step 2 of 2</p>
        <h1 id="form-heading" className="mt-1 text-2xl font-semibold">
          Tell {guesthouse.hostName} when you arrive
        </h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
          {guesthouse.name} · {guesthouse.distanceKm} km from the bus stop
          <DemoBadge />
        </p>
      </div>

      <form
        onSubmit={submit}
        className="space-y-5 rounded-2xl border border-border bg-card p-4 shadow-card"
      >
        <div className="space-y-2">
          <Label htmlFor={`${ids}-point`} className="text-base">
            Where do you arrive?
          </Label>
          <Input
            id={`${ids}-point`}
            value={arrivalPoint}
            onChange={(event) => setArrivalPoint(event.target.value)}
            maxLength={120}
            required
            className="h-12 text-base"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor={`${ids}-date`} className="text-base">
              Date
            </Label>
            <Input
              id={`${ids}-date`}
              type="date"
              min={dateRange?.min}
              max={dateRange?.max}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
              className="h-12 text-base"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${ids}-time`} className="text-base">
              Time
            </Label>
            <Input
              id={`${ids}-time`}
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              required
              className="h-12 text-base"
            />
          </div>
        </div>

        <div className="space-y-2">
          <p id={`${ids}-people`} className="text-base font-medium">
            How many people?
          </p>
          <div
            role="group"
            aria-labelledby={`${ids}-people`}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"
          >
            <Button
              type="button"
              variant="outline"
              className="size-12 rounded-full"
              onClick={() => setPeople((value) => Math.max(1, value - 1))}
              disabled={people <= 1}
              aria-label="One person fewer"
            >
              <Minus />
            </Button>
            <output className="text-center font-display text-2xl font-semibold" aria-live="polite">
              {people} {people === 1 ? "person" : "people"}
            </output>
            <Button
              type="button"
              variant="outline"
              className="size-12 rounded-full"
              onClick={() => setPeople((value) => Math.min(20, value + 1))}
              disabled={people >= 20}
              aria-label="One person more"
            >
              <Plus />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <p id={`${ids}-luggage`} className="text-base font-medium">
            Luggage
          </p>
          <div role="group" aria-labelledby={`${ids}-luggage`} className="grid grid-cols-2 gap-3">
            {LUGGAGE.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={luggage === option.value}
                onClick={() => setLuggage(option.value)}
                className={cn(
                  "min-h-16 rounded-xl border-2 px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  luggage === option.value
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-background hover:border-stone",
                )}
              >
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-sm text-muted-foreground">{option.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${ids}-note`} className="text-base">
            Anything your host should know?{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id={`${ids}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Write in any language — e.g. “Wir haben ein kleines Kind dabei.”"
            className="text-base"
          />
        </div>

        {problem && (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {problem}
          </p>
        )}

        <Button type="submit" size="xl" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Writing your message in Albanian…
            </>
          ) : (
            <>
              <Send aria-hidden="true" />
              Ask my host
            </>
          )}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          We write a short, polite message in Albanian for you and send it to your host. You see
          what it says in {touristLang(lang).label}.
        </p>
      </form>
    </section>
  );
}
