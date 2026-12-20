import raw from "../content/academy.json" with { type: "json" };
import type { ServerConfig } from "./config.js";
import { addDone, db, deleteUser, getUser, listDone, removeDone, upsertUser } from "./db.js";
import { verifyGoogleIdToken } from "./google.js";
import { clearCookie, readSession, sessionCookie, signSession } from "./session.js";

/** Only lessons that exist in content/academy.json are stored. */
const LESSON_IDS = new Set((raw as { lessons: { id: string }[] }).lessons.map((l) => l.id));

const DEV_USER = { id: "dev:estudiante", email: "estudiante@prueba.local", name: "Estudiante de prueba" };

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

const fail = (status: number, error: string) => json({ error }, status);

async function body(request: Request): Promise<Record<string, unknown>> {
  try {
    const b = await request.json();
    return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Mutations must come from our own pages (cookies are SameSite=Lax; this closes the rest). */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

/** FR-004: every `/api/*` route. Dev (Vite), preview (Vite) and Vercel call this same function. */
export async function handle(request: Request, config: ServerConfig): Promise<Response> {
  const { pathname } = new URL(request.url);
  const route = pathname.replace(/\/+$/, "");
  const method = request.method.toUpperCase();
  if (method !== "GET" && !sameOrigin(request)) return fail(403, "origen no permitido");

  try {
    const c = await db(config.dbUrl, config.dbAuthToken);
    const userId = await readSession(request, config.sessionSecret);

    if (route === "/api/session") {
      if (method === "GET") {
        const user = userId ? await getUser(c, userId) : null;
        return json({ user, googleClientId: config.googleClientId ?? null, devLogin: config.devLogin });
      }
      if (method === "POST") {
        const b = await body(request);
        let user;
        if (b.dev === true) {
          if (!config.devLogin) return fail(404, "no existe");
          user = DEV_USER;
        } else {
          if (!config.googleClientId) return fail(503, "login con Google sin configurar");
          if (typeof b.credential !== "string") return fail(400, "falta credential");
          try {
            const g = await (config.verifyGoogle ?? verifyGoogleIdToken)(b.credential, config.googleClientId);
            user = { id: `google:${g.sub}`, email: g.email, name: g.name };
          } catch {
            return fail(401, "token de Google inválido");
          }
        }
        await upsertUser(c, user);
        const token = await signSession(user.id, config.sessionSecret);
        return json({ user }, 200, { "set-cookie": sessionCookie(token, config.secureCookie) });
      }
      if (method === "DELETE") return json({ ok: true }, 200, { "set-cookie": clearCookie(config.secureCookie) });
      return fail(405, "método no permitido");
    }

    if (route === "/api/progress") {
      if (!userId || !(await getUser(c, userId))) return fail(401, "sin sesión");
      if (method === "GET") return json({ done: await listDone(c, userId) });
      if (method === "POST") {
        const b = await body(request);
        const ids = Array.isArray(b.done) ? b.done.filter((x): x is string => typeof x === "string") : null;
        if (!ids) return fail(400, "falta done");
        const unknown = ids.filter((id) => !LESSON_IDS.has(id));
        if (unknown.length) return fail(400, `lecciones desconocidas: ${unknown.join(", ")}`);
        await addDone(c, userId, [...new Set(ids)]);
        return json({ done: await listDone(c, userId) });
      }
      if (method === "PUT") {
        const b = await body(request);
        if (typeof b.id !== "string" || typeof b.done !== "boolean") return fail(400, "falta id/done");
        if (!LESSON_IDS.has(b.id)) return fail(400, `lección desconocida: ${b.id}`);
        if (b.done) await addDone(c, userId, [b.id]);
        else await removeDone(c, userId, b.id);
        return json({ done: await listDone(c, userId) });
      }
      return fail(405, "método no permitido");
    }

    if (route === "/api/account") {
      if (method !== "DELETE") return fail(405, "método no permitido");
      if (!userId) return fail(401, "sin sesión");
      await deleteUser(c, userId);
      return json({ ok: true }, 200, { "set-cookie": clearCookie(config.secureCookie) });
    }

    return fail(404, "no existe");
  } catch (e) {
    console.error("[academy api]", e);
    return fail(500, "error del servidor");
  }
}
