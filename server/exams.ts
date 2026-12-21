import type { Client } from "@libsql/client";
import raw from "../content/academy.json" with { type: "json" };

/**
 * Spec 003: final exam per pathway and completion certificate.
 * The question bank never lives in this public repo (FR-001): production reads it from Turso (`exam_questions`,
 * loaded by scripts/cargar-examenes.mjs from the private marketing repo); the local test sign-in uses the
 * fictitious sample bank in content/examenes-ejemplo.json (FR-011).
 */

export const PASS_RATIO = 0.8;
export const EXAM_MINUTES = 30;
export const RETRY_HOURS = 24;
export const MAX_QUESTIONS = 25;
/** A submit a little after the deadline (network) still counts what was saved. */
const GRACE_MS = 30_000;

interface RawPathway { id: string; title: string; modules: { lessons: string[] }[] }
const PATHWAYS = (raw as unknown as { pathways: RawPathway[] }).pathways;

export function pathwayLessons(pathwayId: string): string[] | null {
  const p = PATHWAYS.find((x) => x.id === pathwayId);
  return p ? p.modules.flatMap((m) => m.lessons) : null;
}

export function pathwayTitle(pathwayId: string): string {
  return PATHWAYS.find((x) => x.id === pathwayId)?.title ?? pathwayId;
}

/** `min(25, ⌈2.5 × lessons⌉)`: fundamentos 25, búsqueda 20, agentes 20, control 15. */
export function examSize(pathwayId: string): number {
  const n = pathwayLessons(pathwayId)?.length ?? 0;
  return Math.min(MAX_QUESTIONS, Math.ceil(2.5 * n));
}

export interface BankQuestion {
  id: string;
  lesson: string;
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
}

/** What an attempt stores: the question as shown (options already shuffled) with its answer. */
export interface ShownQuestion { id: string; lesson: string; question: string; options: string[]; answer: number }

/** What the browser gets: never the answer (FR-001). */
export type PublicQuestion = Omit<ShownQuestion, "answer">;

export function validateBank(pathwayId: string, questions: BankQuestion[]): string[] {
  const errors: string[] = [];
  const lessons = pathwayLessons(pathwayId);
  if (!lessons) return [`ruta desconocida: ${pathwayId}`];
  const ids = new Set<string>();
  for (const q of questions) {
    if (ids.has(q.id)) errors.push(`id repetido: ${q.id}`);
    ids.add(q.id);
    if (!lessons.includes(q.lesson)) errors.push(`${q.id}: lección ajena a la ruta (${q.lesson})`);
    if (!q.question?.trim()) errors.push(`${q.id}: sin enunciado`);
    if (!Array.isArray(q.options) || q.options.length < 3 || q.options.length > 4) errors.push(`${q.id}: 3 o 4 opciones`);
    else if (new Set(q.options.map((o) => o.trim())).size !== q.options.length) errors.push(`${q.id}: opciones repetidas`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options?.length ?? 0)) errors.push(`${q.id}: answer fuera de rango`);
  }
  const size = examSize(pathwayId);
  if (questions.length < 2 * size) errors.push(`el banco necesita al menos ${2 * size} preguntas (tiene ${questions.length})`);
  for (const l of lessons) {
    const n = questions.filter((q) => q.lesson === l).length;
    if (n < 2) errors.push(`la lección ${l} necesita al menos 2 preguntas (tiene ${n})`);
  }
  return errors;
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Every lesson gets ⌊size / lessons⌋ questions; the rest are drawn at random. Options are shuffled. */
export function drawExam(pathwayId: string, bank: BankQuestion[], rand: () => number = Math.random): ShownQuestion[] {
  const lessons = pathwayLessons(pathwayId) ?? [];
  const size = Math.min(examSize(pathwayId), bank.length);
  const per = Math.floor(size / Math.max(lessons.length, 1));
  const picked: BankQuestion[] = [];
  const rest: BankQuestion[] = [];
  for (const l of lessons) {
    const own = shuffle(bank.filter((q) => q.lesson === l), rand);
    picked.push(...own.slice(0, per));
    rest.push(...own.slice(per));
  }
  picked.push(...shuffle(rest, rand).slice(0, size - picked.length));
  return shuffle(picked, rand).map((q) => {
    const order = shuffle(q.options.map((_, i) => i), rand);
    return { id: q.id, lesson: q.lesson, question: q.question, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  });
}

export const publicQuestions = (qs: ShownQuestion[]): PublicQuestion[] =>
  qs.map(({ id, lesson, question, options }) => ({ id, lesson, question, options }));

export function grade(questions: ShownQuestion[], answers: Record<string, number>) {
  const wrong = questions.filter((q) => answers[q.id] !== q.answer);
  const correct = questions.length - wrong.length;
  return {
    correct,
    total: questions.length,
    passed: questions.length > 0 && correct / questions.length >= PASS_RATIO,
    // Which lessons to review, never which answer was right (spec 003 US2).
    review: [...new Set(wrong.map((q) => q.lesson))],
  };
}

// ── storage ──────────────────────────────────────────────────────────────────

export const EXAM_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS exam_questions (
     id TEXT PRIMARY KEY,
     pathway_id TEXT NOT NULL,
     lesson_id TEXT NOT NULL,
     body_json TEXT NOT NULL,
     active INTEGER NOT NULL DEFAULT 1
   )`,
  `CREATE TABLE IF NOT EXISTS exam_attempts (
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     pathway_id TEXT NOT NULL,
     started_at INTEGER NOT NULL,
     deadline_at INTEGER NOT NULL,
     submitted_at INTEGER,
     questions_json TEXT NOT NULL,
     answers_json TEXT NOT NULL DEFAULT '{}',
     correct INTEGER,
     total INTEGER NOT NULL,
     passed INTEGER
   )`,
  `CREATE INDEX IF NOT EXISTS exam_attempts_user ON exam_attempts (user_id, pathway_id, started_at)`,
  `CREATE TABLE IF NOT EXISTS certificates (
     code TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     pathway_id TEXT NOT NULL,
     name TEXT NOT NULL,
     issued_at INTEGER NOT NULL,
     attempt_id TEXT NOT NULL,
     UNIQUE (user_id, pathway_id)
   )`,
];

export async function bankFromDb(c: Client, pathwayId: string): Promise<BankQuestion[]> {
  const r = await c.execute({ sql: "SELECT body_json FROM exam_questions WHERE pathway_id = ? AND active = 1", args: [pathwayId] });
  return r.rows.map((row) => JSON.parse(String(row.body_json)) as BankQuestion);
}

/** Replaces a pathway's bank: new questions in, missing ones inactive (old attempts keep their copy). */
export async function loadBank(c: Client, pathwayId: string, questions: BankQuestion[]): Promise<void> {
  await c.batch(
    [
      { sql: "UPDATE exam_questions SET active = 0 WHERE pathway_id = ?", args: [pathwayId] },
      ...questions.map((q) => ({
        sql: `INSERT INTO exam_questions (id, pathway_id, lesson_id, body_json, active) VALUES (?, ?, ?, ?, 1)
              ON CONFLICT(id) DO UPDATE SET lesson_id = excluded.lesson_id, body_json = excluded.body_json, active = 1`,
        args: [q.id, pathwayId, q.lesson, JSON.stringify(q)],
      })),
    ],
    "write",
  );
}

export interface Attempt {
  id: string;
  pathwayId: string;
  startedAt: number;
  deadlineAt: number;
  submittedAt: number | null;
  questions: ShownQuestion[];
  answers: Record<string, number>;
  correct: number | null;
  total: number;
  passed: boolean | null;
}

function toAttempt(row: Record<string, unknown>): Attempt {
  return {
    id: String(row.id),
    pathwayId: String(row.pathway_id),
    startedAt: Number(row.started_at),
    deadlineAt: Number(row.deadline_at),
    submittedAt: row.submitted_at == null ? null : Number(row.submitted_at),
    questions: JSON.parse(String(row.questions_json)),
    answers: JSON.parse(String(row.answers_json)),
    correct: row.correct == null ? null : Number(row.correct),
    total: Number(row.total),
    passed: row.passed == null ? null : Number(row.passed) === 1,
  };
}

export async function attemptsOf(c: Client, userId: string, pathwayId: string): Promise<Attempt[]> {
  const r = await c.execute({
    sql: "SELECT * FROM exam_attempts WHERE user_id = ? AND pathway_id = ? ORDER BY started_at",
    args: [userId, pathwayId],
  });
  return r.rows.map((row) => toAttempt(row as unknown as Record<string, unknown>));
}

export async function getAttempt(c: Client, userId: string, id: string): Promise<Attempt | null> {
  const r = await c.execute({ sql: "SELECT * FROM exam_attempts WHERE id = ? AND user_id = ?", args: [id, userId] });
  return r.rows[0] ? toAttempt(r.rows[0] as unknown as Record<string, unknown>) : null;
}

export async function createAttempt(c: Client, userId: string, pathwayId: string, questions: ShownQuestion[], now: number): Promise<Attempt> {
  const a: Attempt = {
    id: randomId(16),
    pathwayId,
    startedAt: now,
    deadlineAt: now + EXAM_MINUTES * 60_000,
    submittedAt: null,
    questions,
    answers: {},
    correct: null,
    total: questions.length,
    passed: null,
  };
  await c.execute({
    sql: `INSERT INTO exam_attempts (id, user_id, pathway_id, started_at, deadline_at, questions_json, total)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [a.id, userId, pathwayId, a.startedAt, a.deadlineAt, JSON.stringify(questions), a.total],
  });
  return a;
}

export async function saveAnswers(c: Client, a: Attempt, answers: Record<string, number>): Promise<void> {
  await c.execute({ sql: "UPDATE exam_attempts SET answers_json = ? WHERE id = ? AND submitted_at IS NULL", args: [JSON.stringify(answers), a.id] });
}

export async function submitAttempt(c: Client, a: Attempt, now: number): Promise<Attempt> {
  const g = grade(a.questions, a.answers);
  // Past the deadline the attempt closes at the deadline, with what was saved by then.
  const at = Math.min(now, a.deadlineAt);
  await c.execute({
    sql: "UPDATE exam_attempts SET submitted_at = ?, correct = ?, passed = ? WHERE id = ? AND submitted_at IS NULL",
    args: [at, g.correct, g.passed ? 1 : 0, a.id],
  });
  return { ...a, submittedAt: at, correct: g.correct, passed: g.passed };
}

/** An open attempt past its deadline (+ grace) is closed on read. */
export async function settle(c: Client, attempts: Attempt[], now: number): Promise<Attempt[]> {
  const out: Attempt[] = [];
  for (const a of attempts) out.push(a.submittedAt == null && now > a.deadlineAt + GRACE_MS ? await submitAttempt(c, a, now) : a);
  return out;
}

export const isOpen = (a: Attempt, now: number) => a.submittedAt == null && now <= a.deadlineAt + GRACE_MS;

export interface Certificate { code: string; pathwayId: string; pathwayTitle: string; name: string; issuedAt: number }

function toCertificate(row: Record<string, unknown>): Certificate {
  const pathwayId = String(row.pathway_id);
  return { code: String(row.code), pathwayId, pathwayTitle: pathwayTitle(pathwayId), name: String(row.name), issuedAt: Number(row.issued_at) };
}

export async function certificatesOf(c: Client, userId: string): Promise<Certificate[]> {
  const r = await c.execute({ sql: "SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at", args: [userId] });
  return r.rows.map((row) => toCertificate(row as unknown as Record<string, unknown>));
}

export async function certificateByCode(c: Client, code: string): Promise<Certificate | null> {
  const r = await c.execute({ sql: "SELECT * FROM certificates WHERE code = ?", args: [code.toUpperCase()] });
  return r.rows[0] ? toCertificate(r.rows[0] as unknown as Record<string, unknown>) : null;
}

/** One per person and pathway: issuing again returns the one that exists. */
export async function issueCertificate(c: Client, userId: string, pathwayId: string, name: string, attemptId: string, now: number): Promise<Certificate> {
  const existing = (await certificatesOf(c, userId)).find((x) => x.pathwayId === pathwayId);
  if (existing) return existing;
  const code = randomCode();
  await c.execute({
    sql: "INSERT INTO certificates (code, user_id, pathway_id, name, issued_at, attempt_id) VALUES (?, ?, ?, ?, ?, ?)",
    args: [code, userId, pathwayId, name, now, attemptId],
  });
  return { code, pathwayId, pathwayTitle: pathwayTitle(pathwayId), name, issuedAt: now };
}

export function cleanName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const n = name.replace(/\s+/g, " ").trim().slice(0, 80);
  return n.length >= 2 ? n : null;
}

/** FR-006: 10 characters, no 0/O/1/I, random. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

function randomId(n: number): string {
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
