import { z } from "zod";

export const artSourceIdSchema = z.enum(["met", "aic", "smithsonian", "rijksmuseum", "unsplash"]);

export const searchQuerySchema = z.object({
  q: z.string().min(1),
  source: z.union([artSourceIdSchema, z.literal("all")]).default("all"),
  page: z.coerce.number().int().min(0).default(0),
});
