// @vitest-environment node
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ServerConfig } from "../server/config";
import { handle } from "../server/handlers";
import { certificatePage, linkedInAddUrl } from "../server/certificate-page";
import { drawExam, examSize, grade, pathwayLessons, randomCode, validateBank, type BankQuestion } from "../server/exams";
import sample from "../content/examenes-ejemplo.json";

const dir = mkdtempSync(join(tmpdir(), "academy-exam-"));
let n = 0;
const P = "control";
const LESSONS = pathwayLessons(P)!;
const bank = (sample as unknown as { pathways: Record<string, BankQuestion[]> }).pathways;

function setup() {
  let clock = Date.UTC(2026, 11, 21, 12);
  const cfg: ServerConfig = {
    dbUrl: `file:${join(dir, `e${n++}.db`)}`, sessionSecret: "x".repeat(32), devLogin: true, sampleBank: true,
    secureCookie: false, now: () => clock,
  };
  let cookie = "";
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await handle(new Request(`http://localhost:4173${path}`, {
      method, headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }), cfg);
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0].endsWith("=") ? "" : set.split(";")[0];
    const text = await res.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, body: json, text };
  };
  return {
    call,
    dbUrl: cfg.dbUrl,
    tick: (ms: number) => { clock += ms; },
    signIn: () => call("POST", "/api/session", { dev: true }),
    finishPathway: () => call("POST", "/api/progress", { done: LESSONS }),
  };
}

/** Answers every question as the sample bank says is right («Respuesta correcta»), except `wrong` of them. */
function answersFor(questions: { id: string; options: string[] }[], wrong = 0) {
  return Object.fromEntries(questions.map((q, i) => {
    const right = q.options.indexOf("Respuesta correcta");
    return [q.id, i < wrong ? (right + 1) % q.options.length : right];
  }));
}

describe("exam rules (spec 003)", () => {
  it("sizes: min(25, ⌈2.5 × lessons⌉)", () => {
    expect([examSize("fundamentos"), examSize("busqueda"), examSize("agentes"), examSize("control")]).toEqual([25, 20, 20, 15]);
  });

  it("draws the exam size, at least ⌊size/lessons⌋ per lesson, options shuffled with the answer followed", () => {
    for (const p of ["fundamentos", "busqueda", "agentes", "control"]) {
      const qs = drawExam(p, bank[p]);
      expect(qs).toHaveLength(examSize(p));
      expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
      const lessons = pathwayLessons(p)!;
      for (const l of lessons) expect(qs.filter((q) => q.lesson === l).length).toBeGreaterThanOrEqual(Math.floor(examSize(p) / lessons.length));
      for (const q of qs) expect(q.options[q.answer]).toBe("Respuesta correcta");
    }
  });

  it("80 % exactly passes; below does not; review lists lessons, not answers", () => {
    const qs = drawExam(P, bank[P]);
    const byIdx = (wrong: number) => Object.fromEntries(qs.map((q, i) => [q.id, i < wrong ? (q.answer + 1) % 4 : q.answer]));
    expect(grade(qs, byIdx(3)).passed).toBe(true); // 12/15 = 80 %
    const g = grade(qs, byIdx(4));
    expect(g.passed).toBe(false);
    expect(g.review.every((l) => LESSONS.includes(l))).toBe(true);
  });

  it("the sample bank is valid; a bank too small or off-pathway is not", () => {
    for (const p of Object.keys(bank)) expect(validateBank(p, bank[p])).toEqual([]);
    expect(validateBank(P, bank[P].slice(0, 10)).join(" ")).toContain("al menos 30");
    expect(validateBank(P, [{ ...bank[P][0], lesson: "que-es-un-llm" }]).join(" ")).toContain("ajena");
  });

  it("codes: 10 characters without 0/O/1/I", () => {
    for (let i = 0; i < 200; i++) expect(randomCode()).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
  });
});

describe("exam API (spec 003)", () => {
  it("needs a session and every lesson of the pathway (checked on the server)", async () => {
    const s = setup();
    expect((await s.call("GET", `/api/exam?pathway=${P}`)).status).toBe(401);
    await s.signIn();
    const st = await s.call("GET", `/api/exam?pathway=${P}`);
    expect(st.body).toMatchObject({ size: 15, minutes: 30, passPercent: 80, passed: false });
    expect(st.body.missing).toEqual(LESSONS);
    expect((await s.call("POST", "/api/exam", { pathway: P, action: "start" })).status).toBe(403);
  });

  it("the browser never gets the answers; reloading resumes the same attempt", async () => {
    const s = setup();
    await s.signIn(); await s.finishPathway();
    const a = (await s.call("POST", "/api/exam", { pathway: P, action: "start" })).body.attempt;
    expect(a.questions).toHaveLength(15);
    expect(JSON.stringify(a)).not.toMatch(/"answer"|explanation/);
    await s.call("POST", "/api/exam", { pathway: P, action: "answer", attempt: a.id, answers: { [a.questions[0].id]: 2, bogus: 1 } });
    const again = (await s.call("POST", "/api/exam", { pathway: P, action: "start" })).body.attempt;
    expect(again.id).toBe(a.id);
    expect(again.answers).toEqual({ [a.questions[0].id]: 2 });
  });

  it("failing: score + lessons to review, retry only after 24 h", async () => {
    const s = setup();
    await s.signIn(); await s.finishPathway();
    const a = (await s.call("POST", "/api/exam", { pathway: P, action: "start" })).body.attempt;
    const r = await s.call("POST", "/api/exam", { pathway: P, action: "submit", attempt: a.id, answers: answersFor(a.questions, 6) });
    expect(r.body.result).toMatchObject({ correct: 9, total: 15, passed: false });
    expect(r.body.result.review.length).toBeGreaterThan(0);
    expect(r.body.status.nextAttemptAt).toBeGreaterThan(0);
    expect((await s.call("POST", "/api/exam", { pathway: P, action: "start" })).status).toBe(429);
    s.tick(24 * 3_600_000 + 1);
    expect((await s.call("POST", "/api/exam", { pathway: P, action: "start" })).status).toBe(200);
  });

  it("time is up: what was saved is graded, unanswered count as wrong", async () => {
    const s = setup();
    await s.signIn(); await s.finishPathway();
    const a = (await s.call("POST", "/api/exam", { pathway: P, action: "start" })).body.attempt;
    const some = Object.fromEntries(Object.entries(answersFor(a.questions)).slice(0, 5));
    await s.call("POST", "/api/exam", { pathway: P, action: "answer", attempt: a.id, answers: some });
    s.tick(31 * 60_000);
    expect((await s.call("POST", "/api/exam", { pathway: P, action: "answer", attempt: a.id, answers: answersFor(a.questions) })).status).toBe(409);
    const st = (await s.call("GET", `/api/exam?pathway=${P}`)).body;
    expect(st.open).toBeNull();
    expect(st.last).toMatchObject({ correct: 5, total: 15, passed: false });
  });

  it("passing → one certificate per person and pathway → public page verifies it; deleting the account removes it", async () => {
    const s = setup();
    await s.signIn(); await s.finishPathway();
    expect((await s.call("POST", "/api/certificates", { pathway: P, name: "Ana" })).status).toBe(403);
    const a = (await s.call("POST", "/api/exam", { pathway: P, action: "start" })).body.attempt;
    const r = await s.call("POST", "/api/exam", { pathway: P, action: "submit", attempt: a.id, answers: answersFor(a.questions, 3) });
    expect(r.body.result.passed).toBe(true);
    expect(r.body.status.nextAttemptAt).toBeNull();
    expect((await s.call("POST", "/api/exam", { pathway: P, action: "start" })).status).toBe(409);
    expect((await s.call("POST", "/api/certificates", { pathway: P, name: " " })).status).toBe(400);
    const c = (await s.call("POST", "/api/certificates", { pathway: P, name: "Ana <b>Pérez</b>" })).body.certificate;
    expect(c.code).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
    expect((await s.call("POST", "/api/certificates", { pathway: P, name: "Otro nombre" })).body.certificate.code).toBe(c.code);
    expect((await s.call("GET", "/api/certificates")).body.certificates).toHaveLength(1);

    await s.call("DELETE", "/api/session");
    const page = await s.call("GET", `/api/certificate-page?code=${c.code}`);
    expect(page.status).toBe(200);
    expect(page.text).toContain("Ana &lt;b&gt;Pérez&lt;/b&gt;");
    expect(page.text).not.toContain("<b>Pérez</b>");
    expect(page.text).toContain("Verificado por Doctiling Academy");
    expect(page.text).toContain('content="noindex"');
    expect(page.text).toContain(`/img/certificado/${P}.jpg`);
    expect((await s.call("GET", "/api/certificate-page?code=ZZZZZZZZZZ")).status).toBe(404);
    // In Vercel the rewritten function sees the original path.
    const direct = await s.call("GET", `/certificados/${c.code}`);
    expect(direct.status).toBe(200);
    expect(direct.text).toContain("Verificado por Doctiling Academy");
    const none = await s.call("GET", "/certificados/ZZZZZZZZZZ");
    expect([none.status, none.text.includes("Este certificado no existe")]).toEqual([404, true]);

    await s.signIn();
    await s.call("DELETE", "/api/account");
    expect((await s.call("GET", `/api/certificate?code=${c.code}`)).status).toBe(404);
  });

  it("LinkedIn «add certification» link carries name, organization, date, id and URL", () => {
    const url = linkedInAddUrl({ code: "ABCDEFGH23", pathwayId: P, pathwayTitle: "IA segura y bajo control", name: "Ana", issuedAt: Date.UTC(2026, 11, 21) }, "https://doctiling.academy/certificados/ABCDEFGH23");
    const q = new URL(url).searchParams;
    expect(q.get("startTask")).toBe("CERTIFICATION_NAME");
    expect(q.get("organizationName")).toBe("Doctiling Academy");
    expect([q.get("issueYear"), q.get("issueMonth"), q.get("certId")]).toEqual(["2026", "12", "ABCDEFGH23"]);
    expect(q.get("certUrl")).toContain("/certificados/ABCDEFGH23");
    expect(certificatePage(null, "https://x")).toContain("no existe");
  });
});

describe("anonymous reading counters", () => {
  it("counts known lesson events per day; rejects unknown ones; stores nothing personal", async () => {
    const s = setup();
    const lesson = LESSONS[0];
    expect((await s.call("POST", "/api/events", { lesson, event: "vista" })).status).toBe(204);
    expect((await s.call("POST", "/api/events", { lesson, event: "vista" })).status).toBe(204);
    expect((await s.call("POST", "/api/events", { lesson, event: "escrita_final" })).status).toBe(204);
    expect((await s.call("POST", "/api/events", { lesson: "no-existe", event: "vista" })).status).toBe(400);
    expect((await s.call("POST", "/api/events", { lesson, event: "<script>" })).status).toBe(400);
    expect((await s.call("GET", "/api/events")).status).toBe(405);
    const { db } = await import("../server/db");
    const c = await db(s.dbUrl);
    const r = await c.execute("SELECT * FROM lesson_events ORDER BY event");
    expect(r.columns).toEqual(["day", "lesson_id", "event", "n"]);
    expect(r.rows.map((x) => [x.lesson_id, x.event, Number(x.n)])).toEqual([[lesson, "escrita_final", 1], [lesson, "vista", 2]]);
  });
});
