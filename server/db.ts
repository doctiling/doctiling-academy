import { createClient, type Client } from "@libsql/client";
import { EXAM_SCHEMA } from "./exams.js";

const clients = new Map<string, { client: Client; ready: Promise<void> }>();

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL,
     name TEXT NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS progress (
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     lesson_id TEXT NOT NULL,
     done_at INTEGER NOT NULL,
     PRIMARY KEY (user_id, lesson_id)
   )`,
  // Proof of authorization (Ley 1581): which version of the legal texts each account accepted, and when first.
  `CREATE TABLE IF NOT EXISTS legal_acceptances (
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     version TEXT NOT NULL,
     accepted_at INTEGER NOT NULL,
     PRIMARY KEY (user_id, version)
   )`,
  ...EXAM_SCHEMA,
  // Anonymous reading counters: no user, no IP — day, lesson, event, how many.
  `CREATE TABLE IF NOT EXISTS lesson_events (
     day TEXT NOT NULL,
     lesson_id TEXT NOT NULL,
     event TEXT NOT NULL,
     n INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (day, lesson_id, event)
   )`,
];

/** One client per URL per process; the schema is created once (FR-005). */
export async function db(url: string, authToken?: string): Promise<Client> {
  let entry = clients.get(url);
  if (!entry) {
    const client = createClient({ url, authToken });
    entry = { client, ready: client.batch(SCHEMA, "write").then(() => undefined) };
    clients.set(url, entry);
  }
  await entry.ready;
  return entry.client;
}

export interface User { id: string; email: string; name: string }

export async function upsertUser(c: Client, u: User): Promise<void> {
  await c.execute({
    sql: `INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name`,
    args: [u.id, u.email, u.name, Date.now()],
  });
}

/** Signing in again with the same version keeps the first date. */
export async function acceptLegal(c: Client, userId: string, version: string, at: number): Promise<void> {
  await c.execute({
    sql: "INSERT INTO legal_acceptances (user_id, version, accepted_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
    args: [userId, version, at],
  });
}

export async function getUser(c: Client, id: string): Promise<User | null> {
  const r = await c.execute({ sql: "SELECT id, email, name FROM users WHERE id = ?", args: [id] });
  const row = r.rows[0];
  return row ? { id: String(row.id), email: String(row.email), name: String(row.name) } : null;
}

export async function listDone(c: Client, userId: string): Promise<string[]> {
  const r = await c.execute({ sql: "SELECT lesson_id FROM progress WHERE user_id = ? ORDER BY done_at", args: [userId] });
  return r.rows.map((row) => String(row.lesson_id));
}

export async function addDone(c: Client, userId: string, lessonIds: string[]): Promise<void> {
  if (!lessonIds.length) return;
  const now = Date.now();
  await c.batch(
    lessonIds.map((id) => ({
      sql: "INSERT INTO progress (user_id, lesson_id, done_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
      args: [userId, id, now],
    })),
    "write",
  );
}

export async function removeDone(c: Client, userId: string, lessonId: string): Promise<void> {
  await c.execute({ sql: "DELETE FROM progress WHERE user_id = ? AND lesson_id = ?", args: [userId, lessonId] });
}

export async function deleteUser(c: Client, userId: string): Promise<void> {
  await c.batch(
    [
      { sql: "DELETE FROM progress WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM legal_acceptances WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM exam_attempts WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM certificates WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM users WHERE id = ?", args: [userId] },
    ],
    "write",
  );
}

export async function countEvent(c: Client, day: string, lessonId: string, event: string): Promise<void> {
  await c.execute({
    sql: `INSERT INTO lesson_events (day, lesson_id, event, n) VALUES (?, ?, ?, 1)
          ON CONFLICT(day, lesson_id, event) DO UPDATE SET n = n + 1`,
    args: [day, lessonId, event],
  });
}
