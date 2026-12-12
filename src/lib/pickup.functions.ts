import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { cancelPickupRequest, replyToPickupRequest, withdrawPickupRequest } from "./ladder.server";
import {
  createRequestSchema,
  replySchema,
  resetSchema,
  voiceNoteSchema,
  withdrawSchema,
} from "./pickup";
import {
  createPickupRequest,
  fetchGuesthouses,
  fetchInbox,
  fetchRequest,
  remindHost,
  resetDemoRequests,
  transcribeVoiceNote,
} from "./pickup.server";

export const getGuesthouses = createServerFn({ method: "GET" }).handler(async () =>
  fetchGuesthouses(),
);

export const getPickupRequest = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ id: z.uuid() }).parse(data))
  .handler(async ({ data }) => fetchRequest(data.id));

export const getInbox = createServerFn({ method: "GET" }).handler(async () => fetchInbox());

export const askHost = createServerFn({ method: "POST" })
  .inputValidator((data) => createRequestSchema.parse(data))
  .handler(async ({ data }) => createPickupRequest(data));

export const sendHostReply = createServerFn({ method: "POST" })
  .inputValidator((data) => replySchema.parse(data))
  .handler(async ({ data }) => replyToPickupRequest(data));

export const cancelPickup = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ id: z.uuid() }).parse(data))
  .handler(async ({ data }) => cancelPickupRequest(data.id));

export const withdrawPickup = createServerFn({ method: "POST" })
  .inputValidator((data) => withdrawSchema.parse(data))
  .handler(async ({ data }) => withdrawPickupRequest(data));

export const sendReminder = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ id: z.uuid() }).parse(data))
  .handler(async ({ data }) => remindHost(data.id));

export const resetDemo = createServerFn({ method: "POST" })
  .inputValidator((data) => resetSchema.parse(data))
  .handler(async ({ data }) => resetDemoRequests(data.passcode));

export const transcribeVoice = createServerFn({ method: "POST" })
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Expected a voice note upload");
    return voiceNoteSchema.parse({ audio: data.get("audio") });
  })
  .handler(async ({ data }) => transcribeVoiceNote(data.audio));
