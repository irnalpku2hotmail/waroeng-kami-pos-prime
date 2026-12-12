import { z } from "npm:zod@4";

const AiAgentRequestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationHistory: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().max(4000),
    }).strict(),
  ).max(10).default([]),
}).strict();

export function parseAiAgentRequest(input: unknown) {
  return AiAgentRequestSchema.safeParse(input);
}