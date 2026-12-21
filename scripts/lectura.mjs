#!/usr/bin/env node
/**
 * How much the lessons are read (anonymous counters in Turso, table lesson_events).
 *   npm run lectura            # last 30 days
 *   npm run lectura -- 7       # last 7 days
 * Uses the owner's `turso` CLI session (no token in this repo).
 */
import { execFileSync } from "node:child_process";
import academy from "../content/academy.json" with { type: "json" };

const days = Number(process.argv[2] ?? 30);
const sql = `SELECT lesson_id, event, SUM(n) AS n FROM lesson_events
  WHERE day >= date('now', '-${Math.max(1, Math.floor(days))} days') GROUP BY lesson_id, event`;
const out = execFileSync("turso", ["db", "shell", "doctiling-academy", sql], { encoding: "utf8" });
const counts = new Map();
for (const line of out.trim().split("\n").slice(1)) {
  const [lesson, event, n] = line.trim().split(/\s+/);
  if (!counts.has(lesson)) counts.set(lesson, {});
  counts.get(lesson)[event] = Number(n);
}
const pct = (a, b) => (b ? `${Math.round((100 * (a ?? 0)) / b)} %` : "—");
const rows = [["Lección", "Visitas", "Tutorial visto", "Leyó la mitad", "Leyó hasta el final", "% final/visitas", "Botón «leer»", "Vista previa ▶"]];
let tot = { vista: 0, escrita_final: 0 };
for (const p of academy.pathways) {
  for (const id of p.modules.flatMap((m) => m.lessons)) {
    const c = counts.get(id) ?? {};
    tot.vista += c.vista ?? 0; tot.escrita_final += c.escrita_final ?? 0;
    rows.push([id, c.vista ?? 0, c.tutorial_visto ?? 0, c.escrita_mitad ?? 0, c.escrita_final ?? 0, pct(c.escrita_final, c.vista), c.boton_leer ?? 0, c.clip_previa ?? 0].map(String));
  }
}
rows.push(["TOTAL", String(tot.vista), "", "", String(tot.escrita_final), pct(tot.escrita_final, tot.vista), "", ""]);
const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
console.log(`Lectura de las lecciones — últimos ${days} días\n`);
for (const r of rows) console.log(r.map((x, i) => (i ? x.padStart(w[i]) : x.padEnd(w[i]))).join("  "));
