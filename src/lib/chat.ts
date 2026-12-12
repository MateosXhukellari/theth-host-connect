import { z } from "zod";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

export const chatInputSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .max(20),
  context: z
    .object({
      guesthouses: z.array(
        z.object({
          name: z.string(),
          hostName: z.string(),
          distanceKm: z.number(),
          walkingMinutes: z.number(),
        }),
      ),
      hasActiveRequest: z.boolean(),
      requestStatus: z.string().optional(),
      touristLang: z.string().optional(),
    })
    .optional(),
});
export type ChatInput = z.infer<typeof chatInputSchema>;
