import { createServerFn } from "@tanstack/react-start";

import { chatInputSchema, type ChatInput } from "./chat";
import { chatFailure, streamChat } from "./chat.server";

export const sendChatMessage = createServerFn({ method: "POST" })
  .validator(chatInputSchema)
  .handler(async ({ data }): Promise<{ ok: true; text: string } | { ok: false; message: string }> => {
    const input: ChatInput = data;
    try {
      const chunks = await streamChat(input);
      let text = "";
      for await (const chunk of chunks) {
        text += chunk;
      }
      if (text.trim() === "") {
        return { ok: false, message: "I didn't have a response. Could you rephrase that?" };
      }
      return { ok: true, text: text.trim() };
    } catch (error) {
      return { ok: false, message: chatFailure(error) };
    }
  });
