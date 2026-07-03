import type { FetchLike } from "../../src/modules/art-sources/types.js";

type Responder = (url: string, init?: RequestInit) => { status: number; body: unknown } | undefined;

export function createFakeFetch(responder: Responder): FetchLike {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const result = responder(url, init);
    if (!result) {
      throw new Error(`No fake response configured for ${url}`);
    }
    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: { "content-type": "application/json" },
    });
  }) as FetchLike;
}
