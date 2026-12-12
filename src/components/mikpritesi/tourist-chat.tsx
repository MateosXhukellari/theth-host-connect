import { Loader2, MessageCircle, Send, X, Mountain } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/lib/chat";
import type { Guesthouse } from "@/lib/pickup";
import { useChat } from "@/hooks/use-chat";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "How do I get to Theth?",
  "What should I pack?",
  "Tell me about the Blue Eye trail",
  "How does the pickup work?",
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-1 py-2" aria-label="Guide is typing">
      <span className="size-2 animate-bounce rounded-full bg-primary/40 [animation-delay:0ms]" />
      <span className="size-2 animate-bounce rounded-full bg-primary/40 [animation-delay:150ms]" />
      <span className="size-2 animate-bounce rounded-full bg-primary/40 [animation-delay:300ms]" />
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md border border-border bg-card text-card-foreground",
        )}
      >
        {message.content.split("\n").map((line, i) => (
          <p key={i} className={i > 0 ? "mt-1.5" : ""}>
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

function WelcomeScreen({ onSuggestion }: { onSuggestion: (text: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent">
        <Mountain className="size-7 text-primary" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold">Mirë se vini!</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">
        I'm your Theth travel guide. Ask me anything about getting here, hiking, or how the pickup
        works.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => onSuggestion(text)}
            className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-stone hover:bg-accent"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function ChatInput({
  onSend,
  isPending,
}: {
  onSend: (text: string) => void;
  isPending: boolean;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (value.trim() && !isPending) {
      onSend(value.trim());
      setValue("");
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  useEffect(() => {
    inputRef.current?.focus();
  }, [isPending]);

  return (
    <form onSubmit={submit} className="flex items-end gap-2 border-t border-border bg-card p-3">
      <textarea
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask about Theth…"
        rows={1}
        maxLength={1000}
        disabled={isPending}
        className="max-h-24 min-h-[2.5rem] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-ring disabled:opacity-50"
      />
      <Button
        type="submit"
        size="icon"
        disabled={isPending || value.trim() === ""}
        className="size-10 shrink-0 rounded-xl"
      >
        {isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="size-4" aria-hidden="true" />
        )}
        <span className="sr-only">Send</span>
      </Button>
    </form>
  );
}

export function TouristChat({
  guesthouses,
  hasActiveRequest,
  requestStatus,
  touristLang,
}: {
  guesthouses: Guesthouse[];
  hasActiveRequest: boolean;
  requestStatus?: string;
  touristLang?: string;
}) {
  const chat = useChat({ guesthouses, hasActiveRequest, requestStatus, touristLang });
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat.messages, chat.isPending]);

  return (
    <>
      {/* Chat panel */}
      {chat.isOpen && (
        <div className="fixed right-4 bottom-20 z-50 flex h-[min(32rem,calc(100dvh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-border bg-primary px-4 py-3">
            <Mountain className="size-5 shrink-0 text-primary-foreground" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-primary-foreground">
                Theth Guide
              </p>
              <p className="truncate text-xs text-primary-foreground/70">
                Ask me anything about your trip
              </p>
            </div>
            <button
              type="button"
              onClick={chat.close}
              className="flex size-8 items-center justify-center rounded-lg text-primary-foreground/70 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
              aria-label="Close chat"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {chat.messages.length === 0 ? (
              <WelcomeScreen onSuggestion={chat.sendMessage} />
            ) : (
              <>
                {chat.messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}
                {chat.isPending && <TypingIndicator />}
              </>
            )}
          </div>

          {/* Input */}
          <ChatInput onSend={chat.sendMessage} isPending={chat.isPending} />
        </div>
      )}

      {/* Floating action button */}
      <button
        type="button"
        onClick={chat.toggle}
        aria-label={chat.isOpen ? "Close guide" : "Open Theth travel guide"}
        className={cn(
          "fixed right-4 bottom-4 z-50 flex size-14 items-center justify-center rounded-full shadow-lg transition-all duration-200 hover:scale-105 hover:shadow-xl",
          chat.isOpen
            ? "bg-muted text-muted-foreground"
            : "bg-primary text-primary-foreground",
        )}
      >
        {chat.isOpen ? (
          <X className="size-6" />
        ) : (
          <MessageCircle className="size-6" />
        )}
      </button>
    </>
  );
}
