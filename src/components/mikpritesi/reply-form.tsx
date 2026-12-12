import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Car, Handshake, Loader2, Send, UserCheck, X } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { replyLabelSq, replyOptionsAt } from "@/lib/ladder";
import {
  appendTranscript,
  arrivalParts,
  DEFAULT_ARRIVAL_POINT,
  pickupBeforeArrival,
  type PickupRequest,
  type ReplyOption,
} from "@/lib/pickup";
import { sendHostReply } from "@/lib/pickup.functions";
import { cn } from "@/lib/utils";

import { DemoBadge } from "./brand";
import { VoiceNote } from "./voice-note";

const ICONS: Record<ReplyOption, ReactNode> = {
  host: <UserCheck />,
  driver: <Car />,
  neighbour: <Handshake />,
  cannot: <X />,
};

const VEHICLES = ["Makinë", "Furgon", "Xhip 4x4"];

/** What the demo voice note writes when the microphone or voice-to-text is not available. */
const VOICE_SAMPLES: Record<ReplyOption, string> = {
  host: "Mirë se vini! Vij vetë me makinën time, mos u shqetësoni. Më prisni te stacioni.",
  driver:
    "Po ju dërgoj një shofer të licencuar nga fshati, e njoh mirë. Ju pret te stacioni me furgon.",
  neighbour:
    "Fqinji im po zbret sot në qendër dhe ju merr me vete kur të kthehet. Ndani vetëm shpenzimet e karburantit.",
  cannot:
    "Më vjen shumë keq, sot nuk kam mundësi. Rruga në këmbë është e lehtë, ndiqni rrugën kryesore përgjatë lumit. Ju pres me kafe!",
};

export function hostArrivalPoint(arrivalPoint: string): string {
  return arrivalPoint === DEFAULT_ARRIVAL_POINT
    ? "Stacioni i autobusit në qendër të Thethit"
    : arrivalPoint;
}

export function ReplyForm({ request }: { request: PickupRequest }) {
  const ids = useId();
  const queryClient = useQueryClient();
  const [option, setOption] = useState<ReplyOption | null>(null);
  const [meetingPoint, setMeetingPoint] = useState(hostArrivalPoint(request.arrivalPoint));
  const [pickupTime, setPickupTime] = useState(arrivalParts(request.arrivalAt, "sq").time);
  // The licensed driver answers with their own vehicle and a fixed, known price.
  const fixed = request.tier === 3 ? request.driver : null;
  const [vehicle, setVehicle] = useState(fixed?.vehicle ?? "");
  const [price, setPrice] = useState(fixed ? String(fixed.priceLek) : "");
  const [reply, setReply] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [earlyConfirmed, setEarlyConfirmed] = useState(false);
  const [earlyWarning, setEarlyWarning] = useState(false);

  const send = useServerFn(sendHostReply);
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: async (result) => {
      if (!result.ok) setProblem(result.message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] }),
        queryClient.invalidateQueries({ queryKey: ["pickup-request", request.id] }),
      ]);
    },
    onError: () => setProblem("Diçka nuk shkoi. Provoni përsëri."),
  });

  if (option === null) {
    return (
      <div className="space-y-3">
        <p className="text-lg font-semibold">Kush e merr mysafirin?</p>
        <div className="grid gap-3">
          {replyOptionsAt(request.tier).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setOption(value)}
              className={cn(
                "grid min-h-18 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-7",
                value === "cannot"
                  ? "border-border bg-secondary text-secondary-foreground hover:border-stone"
                  : "border-primary bg-primary text-primary-foreground hover:bg-primary-deep",
              )}
            >
              <span aria-hidden="true">{ICONS[value]}</span>
              <span className="min-w-0">
                <span className="block text-xl leading-tight font-bold">
                  {replyLabelSq(value, request.tier).sq}
                </span>
                <span className="block text-sm opacity-85">
                  {replyLabelSq(value, request.tier).sqHint}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const cannot = option === "cannot";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (option === null) return;
    setProblem(null);
    const amount = price.trim() === "" ? null : Number.parseInt(price, 10);
    if (amount !== null && (Number.isNaN(amount) || amount < 0)) {
      setProblem("Shkruani çmimin vetëm me numra.");
      return;
    }
    if (!cannot && (meetingPoint.trim().length < 2 || pickupTime === "")) {
      setProblem("Shkruani vendin e takimit dhe orën.");
      return;
    }
    // An early pickup is allowed (the bus may be early) but needs a second tap.
    if (!cannot && pickupBeforeArrival(pickupTime, request.arrivalAt) && !earlyConfirmed) {
      setEarlyWarning(true);
      setEarlyConfirmed(true);
      return;
    }
    mutation.mutate({
      data: {
        requestId: request.id,
        tier: request.tier,
        option,
        meetingPoint: meetingPoint.trim(),
        pickupTime,
        vehicle,
        priceLek: cannot ? null : amount,
        replySq: reply.trim(),
      },
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-accent p-3 text-accent-foreground">
        <div className="min-w-0">
          <p className="text-sm">Përgjigjja juaj</p>
          <p className="text-xl leading-tight font-bold">{replyLabelSq(option, request.tier).sq}</p>
          {option === "neighbour" && (
            <p className="text-sm">Vetëm ndarje shpenzimesh, aty ku lejohet.</p>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-12 rounded-xl px-4 text-base"
          onClick={() => setOption(null)}
          disabled={mutation.isPending}
        >
          Ndrysho
        </Button>
      </div>

      {!cannot && (
        <>
          <div className="space-y-2">
            <Label htmlFor={`${ids}-point`} className="text-base">
              Vendi i takimit
            </Label>
            <Input
              id={`${ids}-point`}
              value={meetingPoint}
              onChange={(event) => setMeetingPoint(event.target.value)}
              maxLength={120}
              className="h-14 text-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor={`${ids}-time`} className="text-base">
                Ora
              </Label>
              <Input
                id={`${ids}-time`}
                type="time"
                value={pickupTime}
                onChange={(event) => {
                  setPickupTime(event.target.value);
                  setEarlyConfirmed(false);
                  setEarlyWarning(false);
                }}
                className="h-14 text-lg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${ids}-price`} className="text-base">
                {fixed
                  ? "Çmimi i caktuar (lekë)"
                  : option === "neighbour"
                    ? "Pjesa e shpenzimeve (lekë)"
                    : "Çmimi (lekë)"}
              </Label>
              <Input
                id={`${ids}-price`}
                inputMode="numeric"
                pattern="[0-9]*"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                readOnly={fixed !== null}
                placeholder="Sipas dëshirës"
                className="h-14 text-lg"
              />
              {fixed && <DemoBadge lang="sq" />}
            </div>
          </div>
          <div className="space-y-2">
            <p id={`${ids}-vehicle`} className="text-base font-medium">
              Mjeti <span className="font-normal text-muted-foreground">(sipas dëshirës)</span>
            </p>
            <div role="group" aria-labelledby={`${ids}-vehicle`} className="grid grid-cols-3 gap-2">
              {VEHICLES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={vehicle === value}
                  onClick={() => setVehicle((current) => (current === value ? "" : value))}
                  className={cn(
                    "min-h-14 rounded-xl border-2 px-2 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    vehicle === value
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-background hover:border-stone",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="space-y-2">
        <Label htmlFor={`${ids}-reply`} className="text-base">
          {cannot ? "Arsyeja ose këshilla juaj" : "Mesazhi juaj për mysafirin"}
        </Label>
        <Textarea
          id={`${ids}-reply`}
          value={reply}
          onChange={(event) => setReply(event.target.value)}
          maxLength={600}
          rows={4}
          placeholder={
            cannot
              ? "Sipas dëshirës. P.sh. pse nuk mundeni, ose si të vijë në këmbë."
              : "Shkruani ose flisni shqip, me fjalët tuaja. Ne e përkthejmë për mysafirin."
          }
          className="text-lg"
        />
        <VoiceNote
          sample={VOICE_SAMPLES[option]}
          disabled={mutation.isPending}
          onTranscript={(text) => setReply((current) => appendTranscript(current, text))}
          onSample={setReply}
        />
      </div>

      {earlyWarning && !cannot && (
        <p
          role="alert"
          className="rounded-xl bg-demo p-3 text-base font-medium text-demo-foreground"
        >
          Ora e marrjes është para mbërritjes së mysafirit. Nëse është e saktë, prekni edhe një herë
          për ta dërguar.
        </p>
      )}

      {problem && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 p-3 text-base font-medium text-destructive"
        >
          {problem}
        </p>
      )}

      <Button
        type="submit"
        className="h-16 w-full rounded-2xl text-xl font-bold"
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <>
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            Duke dërguar…
          </>
        ) : (
          <>
            <Send className="size-6" aria-hidden="true" />
            {earlyWarning && !cannot ? "Po, dërgoje gjithsesi" : "Dërgo përgjigjen"}
          </>
        )}
      </Button>
    </form>
  );
}
