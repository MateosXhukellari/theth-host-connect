import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useRef, useState } from "react";

import type { ChatMessage } from "@/lib/chat";
import { sendChatMessage } from "@/lib/chat.functions";
import type { Guesthouse } from "@/lib/pickup";

interface ChatContext {
  guesthouses: Guesthouse[];
  hasActiveRequest: boolean;
  requestStatus?: string;
  touristLang?: string;
}

export function useChat(context: ChatContext) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const idCounter = useRef(0);

  const send = useServerFn(sendChatMessage);

  const mutation = useMutation({
    mutationFn: async (userMessage: string) => {
      const userMsg: ChatMessage = {
        id: `msg-${++idCounter.current}`,
        role: "user",
        content: userMessage,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);

      const history = [...messages, userMsg]
        .slice(-18)
        .map((m) => ({ role: m.role, content: m.content }));

      const result = await send({
        data: {
          message: userMessage,
          history,
          context: {
            guesthouses: context.guesthouses.map((g) => ({
              name: g.name,
              hostName: g.hostName,
              distanceKm: g.distanceKm,
              walkingMinutes: g.walkingMinutes,
            })),
            hasActiveRequest: context.hasActiveRequest,
            requestStatus: context.requestStatus,
            touristLang: context.touristLang,
          },
        },
      });

      const assistantMsg: ChatMessage = {
        id: `msg-${++idCounter.current}`,
        role: "assistant",
        content: result.ok ? result.text : result.message,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      return assistantMsg;
    },
  });

  const sendMessage = useCallback(
    (text: string) => {
      if (text.trim() && !mutation.isPending) {
        mutation.mutate(text.trim());
      }
    },
    [mutation],
  );

  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const close = useCallback(() => setIsOpen(false), []);

  return {
    messages,
    isOpen,
    isPending: mutation.isPending,
    sendMessage,
    toggle,
    close,
  };
}
