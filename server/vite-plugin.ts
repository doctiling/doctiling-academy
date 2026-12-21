import { randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect, Plugin } from "vite";
import type { ServerConfig } from "./config.js";
import { handle } from "./handlers.js";

/**
 * US4: serves `/api/*` in `npm run dev` and `npm run preview` with the same handler as Vercel.
 * Local only: a libSQL file in `.data/`, a per-process session secret and the test sign-in (FR-008).
 */
export function academyApi(env: Record<string, string | undefined>): Plugin {
  const config: ServerConfig = {
    dbUrl: env.TURSO_DATABASE_URL ?? "file:.data/academy.db",
    dbAuthToken: env.TURSO_AUTH_TOKEN,
    sessionSecret: env.SESSION_SECRET ?? randomBytes(32).toString("hex"),
    googleClientId: env.GOOGLE_CLIENT_ID,
    devLogin: true,
    sampleBank: true,
    secureCookie: false,
  };
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    // The public certificate page is a function in Vercel too (vercel.json rewrite).
    const cert = /^\/certificados\/([A-Za-z0-9]+)\/?$/.exec(req.url?.split("?")[0] ?? "");
    if (cert) req.url = `/api/certificate-page?code=${cert[1]}`;
    if (!req.url?.startsWith("/api/")) return next();
    void serve(req, res, config).catch(next);
  };
  return {
    name: "academy-api",
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}

async function serve(req: IncomingMessage, res: ServerResponse, config: ServerConfig) {
  if (config.dbUrl.startsWith("file:")) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(".data", { recursive: true });
  }
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const request = new Request(`http://${req.headers.host ?? "localhost"}${req.url}`, {
    method: req.method,
    headers,
    body: chunks.length && req.method !== "GET" && req.method !== "HEAD" ? Buffer.concat(chunks) : undefined,
  });
  const response = await handle(request, config);
  res.statusCode = response.status;
  response.headers.forEach((v, k) => res.setHeader(k, v));
  res.end(Buffer.from(await response.arrayBuffer()));
}
