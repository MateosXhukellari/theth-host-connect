import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Undo2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LAST_TIER } from "@/lib/ladder";
import { appendTranscript, type PickupRequest } from "@/lib/pickup";
import { withdrawPickup } from "@/lib/pickup.functions";

import { VoiceNote } from "./voice-note";

const SAMPLE = "Më falni shumë, më doli një punë e papritur dhe nuk mund të vij më.";

/** For whoever confirmed a pickup and can no longer come: one button, a confirm step, an optional reason. */
export function WithdrawPickup({ request }: { request: PickupRequest }) {
  const id = useId();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const withdraw = useServerFn(withdrawPickup);
  const mutation = useMutation({
    mutationFn: withdraw,
    onSuccess: async (result) => {
      if (result.ok) setOpen(false);
      else setProblem(result.message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] }),
        queryClient.invalidateQueries({ queryKey: ["pickup-request", request.id] }),
      ]);
    },
    onError: () => setProblem("Diçka nuk shkoi. Provoni përsëri."),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    mutation.mutate({ data: { requestId: request.id, reasonSq: reason.trim() } });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-14 w-full rounded-xl border-destructive text-lg font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => {
          setProblem(null);
          setOpen(true);
        }}
      >
        <Undo2 className="size-5" aria-hidden="true" />
        Nuk mund të vij më
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent
          lang="sq"
          className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl sm:max-w-md"
        >
          <form onSubmit={submit} className="space-y-4">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-xl">
                Nuk mund të vini më?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                {request.tier === LAST_TIER
                  ? "Mysafiri njoftohet menjëherë se nuk ka marrje të konfirmuar dhe sheh rrugën në këmbë."
                  : "Mysafiri njoftohet menjëherë dhe kërkesa kalon vetë te rezerva."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              <Label htmlFor={id} className="text-base">
                Arsyeja <span className="font-normal text-muted-foreground">(sipas dëshirës)</span>
              </Label>
              <Textarea
                id={id}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={300}
                rows={3}
                placeholder="Shkruani ose flisni shqip. Ne e përkthejmë për mysafirin."
                className="text-lg"
              />
              <VoiceNote
                sample={SAMPLE}
                disabled={mutation.isPending}
                onTranscript={(text) =>
                  setReason((current) => appendTranscript(current, text).slice(0, 300))
                }
                onSample={setReason}
              />
            </div>
            {problem && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 p-3 text-base font-medium text-destructive"
              >
                {problem}
              </p>
            )}
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel type="button" className="h-14 rounded-xl text-lg">
                Jo, vij
              </AlertDialogCancel>
              <Button
                type="submit"
                disabled={mutation.isPending}
                className="h-14 rounded-xl bg-destructive text-lg font-bold text-destructive-foreground hover:bg-destructive/90"
              >
                {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Po, nuk mund të vij
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
