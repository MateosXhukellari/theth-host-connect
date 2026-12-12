import { useCallback, useEffect, useRef, useState } from "react";

import { VOICE_MIME_TYPES } from "@/lib/pickup";

export type RecorderProblem = "unsupported" | "denied";

type Handlers = {
  maxSeconds: number;
  onRecorded: (audio: Blob) => void;
  onProblem: (problem: RecorderProblem) => void;
};

/**
 * Records one short voice note with the microphone. Recording stops by itself at `maxSeconds`.
 * `stop` keeps the take and hands it to `onRecorded`; `discard` throws it away.
 */
export function useVoiceRecorder(handlers: Handlers) {
  const latest = useRef(handlers);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const keepRef = useRef(true);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    latest.current = handlers;
  });

  const release = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    for (const track of streamRef.current?.getTracks() ?? []) track.stop();
    streamRef.current = null;
    recorderRef.current = null;
  }, []);

  const finish = useCallback((keep: boolean) => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    keepRef.current = keep;
    recorder.stop();
  }, []);

  const start = useCallback(async () => {
    if (recorderRef.current) return;
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      latest.current.onProblem("unsupported");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      const denied =
        error instanceof DOMException &&
        (error.name === "NotAllowedError" || error.name === "SecurityError");
      latest.current.onProblem(denied ? "denied" : "unsupported");
      return;
    }
    const mimeType = VOICE_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        audioBitsPerSecond: 32_000,
        ...(mimeType ? { mimeType } : {}),
      });
    } catch {
      for (const track of stream.getTracks()) track.stop();
      latest.current.onProblem("unsupported");
      return;
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      const audio = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
      release();
      setRecording(false);
      if (keepRef.current) latest.current.onRecorded(audio);
    };
    streamRef.current = stream;
    recorderRef.current = recorder;
    keepRef.current = true;
    recorder.start();

    const startedAt = Date.now();
    const limit = latest.current.maxSeconds;
    timerRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(Math.min(elapsed, limit));
      if (elapsed >= limit) finish(true);
    }, 250);
    setSeconds(0);
    setRecording(true);
  }, [finish, release]);

  // Leaving the form mid-recording drops the take and frees the microphone.
  useEffect(
    () => () => {
      keepRef.current = false;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      release();
    },
    [release],
  );

  const stop = useCallback(() => finish(true), [finish]);
  const discard = useCallback(() => finish(false), [finish]);

  return { recording, seconds, start, stop, discard };
}
