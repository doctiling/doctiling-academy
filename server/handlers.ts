import raw from "../content/academy.json" with { type: "json" };
import type { ServerConfig } from "./config.js";
import { acceptLegal, addDone, countEvent, db, deleteUser, getUser, listDone, removeDone, upsertUser } from "./db.js";
import { verifyGoogleIdToken } from "./google.js";
import { EVENTS } from "../src/analytics.js";
import { LEGAL_UPDATED } from "../src/legalVersion.js";
import sample from "../content/examenes-ejemplo.json" with { type: "json" };
import { certificatePage } from "./certificate-page.js";
import {
  EXAM_MINUTES, PASS_RATIO, RETRY_HOURS, attemptsOf, bankFromDb, certificateByCode, certificatesOf, cleanName,
  createAttempt, drawExam, examSize, getAttempt, grade, isOpen, issueCertificate, pathwayLessons, publicQuestions,
  saveAnswers, settle, submitAttempt, type Attempt, type BankQuestion,
} from "./exams.js";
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

/** An attempt as the browser sees it: questions without answers, what was saved, and the server's clock. */
function view(a: Attempt, now: number) {
  return { id: a.id, pathway: a.pathwayId, deadlineAt: a.deadlineAt, now, questions: publicQuestions(a.questions), answers: a.answers };
}

function result(a: Attempt) {
  const g = grade(a.questions, a.answers);
  return { attempt: a.id, correct: a.correct ?? g.correct, total: a.total, passed: !!a.passed, review: g.review, submittedAt: a.submittedAt };
}

/** Only answers to this attempt's questions, as option indexes. */
function cleanAnswers(a: Attempt, raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const q of a.questions) {
    const v = (raw as Record<string, unknown>)[q.id];
    if (Number.isInteger(v) && (v as number) >= 0 && (v as number) < q.options.length) out[q.id] = v as number;
  }
  return out;
}

/** The version the sign-in dialog showed: a tab opened before an update may send an older one, never a future one. */
function acceptedVersion(raw: unknown): string | null {
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw <= LEGAL_UPDATED ? raw : null;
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
        const terms = acceptedVersion(b.terms);
        let user;
        if (b.dev === true) {
          if (!config.devLogin) return fail(404, "no existe");
          user = DEV_USER;
        } else {
          if (!config.googleClientId) return fail(503, "login con Google sin configurar");
          if (typeof b.credential !== "string") return fail(400, "falta credential");
          if (!terms) return fail(400, "falta aceptar los términos");
          try {
            const g = await (config.verifyGoogle ?? verifyGoogleIdToken)(b.credential, config.googleClientId);
            user = { id: `google:${g.sub}`, email: g.email, name: g.name };
          } catch {
            return fail(401, "token de Google inválido");
          }
        }
        await upsertUser(c, user);
        if (terms) await acceptLegal(c, user.id, terms, config.now?.() ?? Date.now());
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

    const now = config.now?.() ?? Date.now();

    // Anonymous reading counters (no session, nothing personal): only known lessons and events.
    if (route === "/api/events") {
      if (method !== "POST") return fail(405, "método no permitido");
      const b = await body(request);
      const lesson = String(b.lesson ?? "");
      const event = String(b.event ?? "");
      if (!LESSON_IDS.has(lesson) || !(EVENTS as readonly string[]).includes(event)) return fail(400, "evento desconocido");
      await countEvent(c, new Date(now).toISOString().slice(0, 10), lesson, event);
      return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
    }


    // Spec 003 US4: anyone can verify a certificate; no session needed.
    // Vercel hands the rewritten function the ORIGINAL url (/certificados/<code>); local dev rewrites to the query.
    const certPath = /^\/certificados\/([A-Za-z0-9]+)$/.exec(route);
    if (certPath || route === "/api/certificate-page" || route === "/api/certificate") {
      if (method !== "GET") return fail(405, "método no permitido");
      const code = certPath?.[1] ?? new URL(request.url).searchParams.get("code") ?? "";
      const cert = /^[A-Za-z0-9]{6,16}$/.test(code) ? await certificateByCode(c, code) : null;
      if (!certPath && route === "/api/certificate") return cert ? json({ certificate: cert }) : fail(404, "no existe");
      return new Response(certificatePage(cert, new URL(request.url).origin), {
        status: cert ? 200 : 404,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
      });
    }

    if (route === "/api/exam" || route === "/api/certificates") {
      const user = userId ? await getUser(c, userId) : null;
      if (!user) return fail(401, "sin sesión");

      if (route === "/api/certificates") {
        if (method === "GET") return json({ certificates: await certificatesOf(c, user.id) });
        if (method !== "POST") return fail(405, "método no permitido");
        const b = await body(request);
        const pathwayId = String(b.pathway ?? "");
        if (!pathwayLessons(pathwayId)) return fail(400, "ruta desconocida");
        const name = cleanName(b.name);
        if (!name) return fail(400, "escribe tu nombre (2 a 80 caracteres)");
        const passed = (await attemptsOf(c, user.id, pathwayId)).find((a) => a.passed);
        if (!passed) return fail(403, "primero aprueba el examen de esta ruta");
        return json({ certificate: await issueCertificate(c, user.id, pathwayId, name, passed.id, now) });
      }

      const b = method === "GET" ? {} : await body(request);
      const pathwayId = String(method === "GET" ? new URL(request.url).searchParams.get("pathway") ?? "" : b.pathway ?? "");
      const lessons = pathwayLessons(pathwayId);
      if (!lessons) return fail(400, "ruta desconocida");
      const attempts = await settle(c, await attemptsOf(c, user.id, pathwayId), now);
      const done = new Set(await listDone(c, user.id));
      const missing = lessons.filter((l) => !done.has(l));
      const open = attempts.find((a) => isOpen(a, now));
      const last = [...attempts].reverse().find((a) => a.submittedAt != null);
      const passed = attempts.find((a) => a.passed);
      const nextAt = !passed && last ? last.submittedAt! + RETRY_HOURS * 3_600_000 : null;
      const certificate = (await certificatesOf(c, user.id)).find((x) => x.pathwayId === pathwayId) ?? null;
      const status = () => ({
        pathway: pathwayId,
        size: examSize(pathwayId),
        minutes: EXAM_MINUTES,
        passPercent: Math.round(PASS_RATIO * 100),
        missing,
        open: open ? { id: open.id } : null,
        passed: !!passed,
        last: last ? result(last) : null,
        nextAttemptAt: nextAt && nextAt > now ? nextAt : null,
        certificate,
        name: user.name,
      });

      if (method === "GET") return json(status());
      if (method !== "POST") return fail(405, "método no permitido");

      if (b.action === "start") {
        if (open) return json({ attempt: view(open, now) });
        if (missing.length) return fail(403, "completa todas las lecciones de la ruta antes del examen");
        if (passed) return fail(409, "ya aprobaste este examen");
        if (nextAt && nextAt > now) return fail(429, "todavía no puedes reintentar");
        const bank = config.sampleBank
          ? ((sample as unknown as { pathways: Record<string, BankQuestion[]> }).pathways[pathwayId] ?? [])
          : await bankFromDb(c, pathwayId);
        if (bank.length < examSize(pathwayId)) return fail(503, "el examen de esta ruta todavía no está disponible");
        return json({ attempt: view(await createAttempt(c, user.id, pathwayId, drawExam(pathwayId, bank), now), now) });
      }

      const a = typeof b.attempt === "string" ? await getAttempt(c, user.id, b.attempt) : null;
      if (!a || a.pathwayId !== pathwayId) return fail(404, "intento no encontrado");
      if (b.action === "answer") {
        if (!isOpen(a, now)) return fail(409, "el intento ya terminó");
        const answers = cleanAnswers(a, b.answers);
        await saveAnswers(c, a, answers);
        return json({ ok: true, saved: Object.keys(answers).length });
      }
      if (b.action === "submit") {
        let cur = a;
        if (cur.submittedAt == null) {
          if (isOpen(cur, now) && b.answers) {
            cur = { ...cur, answers: cleanAnswers(cur, b.answers) };
            await saveAnswers(c, cur, cur.answers);
          }
          cur = await submitAttempt(c, cur, now);
        }
        return json({ result: result(cur), status: { ...status(), ...(await (async () => {
          const again = await attemptsOf(c, user.id, pathwayId);
          const passedNow = again.find((x) => x.passed);
          const lastNow = again.filter((x) => x.submittedAt != null).pop()!;
          const next = !passedNow ? lastNow.submittedAt! + RETRY_HOURS * 3_600_000 : null;
          return { open: null, passed: !!passedNow, last: result(lastNow), nextAttemptAt: next && next > now ? next : null };
        })()) } });
      }
      return fail(400, "acción desconocida");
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
