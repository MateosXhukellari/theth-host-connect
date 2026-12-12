import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mic, Square, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useVoiceRecorder, type RecorderProblem } from "@/hooks/use-voice-recorder";
import { MAX_VOICE_SECONDS, recordingClock, voiceProblem } from "@/lib/pickup";
import { transcribeVoice } from "@/lib/pickup.functions";

const PROBLEMS: Record<RecorderProblem, string> = {
  unsupported:
    "Ky telefon nuk e lejon regjistrimin e zërit. Shkruani mesazhin ose përdorni mesazhin shembull.",
  denied:
    "Mikrofoni nuk u lejua. Lejojeni te cilësimet e shfletuesit, ose shkruani mesazhin. Mund të përdorni edhe mesazhin shembull.",
};
const UNAVAILABLE =
  "Zëri nuk mund të kthehet në tekst tani. Shkruani mesazhin ose përdorni mesazhin shembull.";
const NOTHING_HEARD = "Nuk u dëgjua asgjë. Provoni përsëri, më afër telefonit.";

/**
 * The host speaks, the reply box gets the words. When the microphone or voice-to-text is not
 * available, the button goes back to the demo sample and says why.
 */
export function VoiceNote({
  sample,
  disabled,
  onTranscript,
  onSample,
}: {
  sample: string;
  disabled: boolean;
  onTranscript: (text: string) => void;
  onSample: (text: string) => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const [simulated, setSimulated] = useState(false);

  const transcribe = useServerFn(transcribeVoice);
  const mutation = useMutation({
    mutationFn: (audio: Blob) => {
      const data = new FormData();
      data.set("audio", audio, "voice-note");
      return transcribe({ data });
    },
    onSuccess: (result) => {
      if (result.ok) {
        onTranscript(result.text);
        setNotice("Kontrolloni tekstin më sipër. Mund ta ndryshoni para se ta dërgoni.");
        return;
      }
      setNotice(result.message);
      if (result.fallback) setSimulated(true);
    },
    onError: () => {
      setNotice(UNAVAILABLE);
      setSimulated(true);
    },
  });

  const recorder = useVoiceRecorder({
    maxSeconds: MAX_VOICE_SECONDS,
    onRecorded: (audio) => {
      const problem = voiceProblem(audio.size, audio.type);
      if (problem === "empty") {
        setNotice(NOTHING_HEARD);
      } else if (problem === null) {
        setNotice(null);
        mutation.mutate(audio);
      } else {
        setNotice(UNAVAILABLE);
        setSimulated(true);
      }
    },
    onProblem: (problem) => {
      setNotice(PROBLEMS[problem]);
      setSimulated(true);
    },
  });

  return (
    <div className="space-y-2">
      {recorder.recording ? (
        <div className="space-y-3 rounded-xl border-2 border-destructive bg-destructive/5 p-3">
          <p className="flex items-center gap-3 text-xl font-bold">
            <span
              className="size-3 shrink-0 rounded-full bg-destructive motion-safe:animate-pulse"
              aria-hidden="true"
            />
            <span>Po regjistrohet</span>
            <span role="timer" aria-label="Kohëzgjatja" className="ml-auto tabular-nums">
              {recordingClock(recorder.seconds)} / {recordingClock(MAX_VOICE_SECONDS)}
            </span>
          </p>
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
            <Button
              type="button"
              className="h-14 rounded-xl text-lg font-bold"
              onClick={recorder.stop}
            >
              <Square className="size-5" aria-hidden="true" />
              Ndalo
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-14 rounded-xl text-lg"
              onClick={() => {
                recorder.discard();
                setNotice("Regjistrimi u fshi.");
              }}
            >
              <Trash2 className="size-5" aria-hidden="true" />
              Fshi
            </Button>
          </div>
        </div>
      ) : mutation.isPending ? (
        <p
          role="status"
          className="flex min-h-14 items-center justify-center gap-3 rounded-xl border border-border text-base font-medium"
        >
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          Duke e kthyer zërin në tekst…
        </p>
      ) : simulated ? (
        <Button
          type="button"
          variant="outline"
          className="h-14 w-full rounded-xl text-base"
          onClick={() => onSample(sample)}
          disabled={disabled}
        >
          <Mic className="size-5" aria-hidden="true" />
          Mesazh zanor (demo)
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="h-14 w-full rounded-xl text-base"
          onClick={() => {
            setNotice(null);
            void recorder.start();
          }}
          disabled={disabled}
        >
          <Mic className="size-5" aria-hidden="true" />
          Mesazh zanor
        </Button>
      )}

      {notice && (
        <p role="status" className="rounded-xl bg-secondary p-3 text-base">
          {notice}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {simulated
          ? "Në demo, butoni i zërit shkruan një mesazh shembull. Mund ta ndryshoni."
          : "Prekni dhe flisni shqip, deri në 1 minutë. Teksti shfaqet më sipër; regjistrimi nuk ruhet."}
      </p>
    </div>
  );
}
