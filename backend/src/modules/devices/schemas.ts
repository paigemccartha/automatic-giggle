import { z } from "zod";

export const pairStartBodySchema = z.object({
  platform: z.enum(["appletv", "ios", "roku", "firetv"]),
});

export const pairCompleteBodySchema = z.object({
  code: z.string().length(6),
});

export type PairStartBody = z.infer<typeof pairStartBodySchema>;
export type PairCompleteBody = z.infer<typeof pairCompleteBodySchema>;
