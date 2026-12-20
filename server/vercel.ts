import { productionConfig } from "./config.js";
import { handle } from "./handlers.js";

/** Vercel functions (Node runtime, Web handlers). Dev login is never on here (FR-008). */
export async function vercelHandler(request: Request): Promise<Response> {
  const config = productionConfig();
  if ("missing" in config) {
    console.error("[academy api] faltan variables:", config.missing.join(", "));
    return new Response(JSON.stringify({ error: "servidor sin configurar" }), {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return handle(request, config);
}
