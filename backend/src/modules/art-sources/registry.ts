import { config } from "../../config.js";
import { createAicAdapter } from "./aic.js";
import { createMetAdapter } from "./met.js";
import { createRijksmuseumAdapter } from "./rijksmuseum.js";
import { createSmithsonianAdapter } from "./smithsonian.js";
import { createUnsplashAdapter } from "./unsplash.js";
import type { ArtSourceAdapter, ArtSourceId } from "./types.js";

export function buildArtSourceRegistry(): Map<ArtSourceId, ArtSourceAdapter> {
  const registry = new Map<ArtSourceId, ArtSourceAdapter>();

  registry.set("met", createMetAdapter());
  registry.set("aic", createAicAdapter());

  if (config.artSources.smithsonianApiKey) {
    registry.set("smithsonian", createSmithsonianAdapter(config.artSources.smithsonianApiKey));
  }
  if (config.artSources.rijksmuseumApiKey) {
    registry.set("rijksmuseum", createRijksmuseumAdapter(config.artSources.rijksmuseumApiKey));
  }
  if (config.artSources.unsplashAccessKey) {
    registry.set("unsplash", createUnsplashAdapter(config.artSources.unsplashAccessKey));
  }

  return registry;
}
