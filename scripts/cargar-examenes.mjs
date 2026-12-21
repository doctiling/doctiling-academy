#!/usr/bin/env node
/**
 * Spec 003 FR-001: loads the PRIVATE exam bank (doctiling-marketing academia/examenes/<ruta>.json) into Turso.
 * The bank is read from the path given; it is never copied into this public repo.
 *
 *   node scripts/cargar-examenes.mjs ../marketing/academia/examenes            # validate only
 *   TURSO_DATABASE_URL=… TURSO_AUTH_TOKEN=… node scripts/cargar-examenes.mjs <dir> --load
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { EXAM_SCHEMA, loadBank, validateBank } from "../server/exams.ts";

const [dir, flag] = process.argv.slice(2);
if (!dir) { console.error("uso: node scripts/cargar-examenes.mjs <carpeta del banco> [--load]"); process.exit(2); }
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
let bad = 0;
const banks = [];
for (const f of files) {
  const b = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const errors = validateBank(b.pathway, b.questions ?? []);
  console.log(`${errors.length ? "✗" : "✓"} ${b.pathway}: ${b.questions?.length ?? 0} preguntas${errors.length ? "\n    " + errors.join("\n    ") : ""}`);
  bad += errors.length;
  banks.push(b);
}
if (bad) process.exit(1);
if (flag !== "--load") { console.log("válido (sin --load no se escribe nada)"); process.exit(0); }
const url = process.env.TURSO_DATABASE_URL;
if (!url) { console.error("falta TURSO_DATABASE_URL"); process.exit(2); }
const c = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
await c.batch(EXAM_SCHEMA, "write");
for (const b of banks) await loadBank(c, b.pathway, b.questions);
const r = await c.execute("SELECT pathway_id, count(*) n FROM exam_questions WHERE active = 1 GROUP BY pathway_id");
console.log("en la base:", r.rows.map((x) => `${x.pathway_id}=${x.n}`).join(" "));
