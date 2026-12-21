#!/usr/bin/env node
// Validates content/academy.json (FR-001). The JSON is the whole site: a broken id, an orphan lesson or a bad
// video id compiles fine and ships a dead page, so the gate checks it here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LEVELS = ["basico", "intermedio", "avanzado"];
const ACCENTS = ["sage", "sand", "navy", "alert"];
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VIDEO = /^[A-Za-z0-9_-]{11}$/;
const FORBIDDEN_DOMAIN = /doctiling\.com/i;

export function validate(c) {
  const e = [];
  const str = (v, where) => (typeof v === "string" && v.trim() ? true : (e.push(`${where}: texto requerido`), false));
  if (!c || typeof c !== "object") return ["el contenido no es un objeto"];
  for (const k of ["name", "url", "tagline", "description", "productUrl"]) str(c.site?.[k], `site.${k}`);
  if (!Array.isArray(c.pathways) || !c.pathways.length) e.push("pathways: al menos uno");
  if (!Array.isArray(c.lessons) || !c.lessons.length) e.push("lessons: al menos una");
  if (e.length) return e;

  const lessonIds = new Set();
  for (const [i, l] of c.lessons.entries()) {
    const w = `lessons[${i}]${l?.id ? ` (${l.id})` : ""}`;
    if (!ID.test(l.id ?? "")) e.push(`${w}: id inválido (kebab-case)`);
    else if (lessonIds.has(l.id)) e.push(`${w}: id repetido`);
    lessonIds.add(l.id);
    str(l.title, `${w}.title`);
    str(l.summary, `${w}.summary`);
    if (!Number.isInteger(l.minutes) || l.minutes < 1 || l.minutes > 120) e.push(`${w}.minutes: entero 1–120`);
    if (l.videoId !== null && !VIDEO.test(l.videoId ?? "")) e.push(`${w}.videoId: null o un id de YouTube de 11 caracteres`);
    if (l.demoVideoId != null && !VIDEO.test(l.demoVideoId)) e.push(`${w}.demoVideoId: null o un id de YouTube de 11 caracteres`);
    if (!Array.isArray(l.concepts) || !l.concepts.length) e.push(`${w}.concepts: al menos uno`);
    else l.concepts.forEach((k, j) => { str(k.term, `${w}.concepts[${j}].term`); str(k.text, `${w}.concepts[${j}].text`); });
    str(l.doctiling?.text, `${w}.doctiling.text`);
    if (typeof l.doctiling?.path !== "string" || (l.doctiling.path && !l.doctiling.path.startsWith("/")))
      e.push(`${w}.doctiling.path: "" o una ruta que empieza con /`);
    if (!Array.isArray(l.resources)) e.push(`${w}.resources: lista`);
    else l.resources.forEach((r, j) => {
      str(r.title, `${w}.resources[${j}].title`);
      if (!/^https:\/\//.test(r.url ?? "")) e.push(`${w}.resources[${j}].url: https requerido`);
    });
    if (l.quiz != null) {
      const q = l.quiz;
      str(q.question, `${w}.quiz.question`);
      str(q.explanation, `${w}.quiz.explanation`);
      if (!Array.isArray(q.options) || q.options.length < 2) e.push(`${w}.quiz.options: al menos dos`);
      else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) e.push(`${w}.quiz.answer: índice fuera de las opciones`);
    }
    if (!Array.isArray(l.requires)) e.push(`${w}.requires: lista`);
  }
  for (const l of c.lessons) for (const r of l.requires ?? [])
    if (!lessonIds.has(r)) e.push(`lessons (${l.id}).requires: «${r}» no existe`);
    else if (r === l.id) e.push(`lessons (${l.id}).requires: se requiere a sí misma`);

  const used = new Map();
  const pathwayIds = new Set();
  for (const [i, p] of c.pathways.entries()) {
    const w = `pathways[${i}]${p?.id ? ` (${p.id})` : ""}`;
    if (!ID.test(p.id ?? "")) e.push(`${w}: id inválido`);
    else if (pathwayIds.has(p.id)) e.push(`${w}: id repetido`);
    pathwayIds.add(p.id);
    str(p.title, `${w}.title`);
    str(p.tagline, `${w}.tagline`);
    if (!LEVELS.includes(p.level)) e.push(`${w}.level: ${LEVELS.join("|")}`);
    if (!ACCENTS.includes(p.accent)) e.push(`${w}.accent: ${ACCENTS.join("|")}`);
    str(p.badge?.name, `${w}.badge.name`);
    str(p.badge?.description, `${w}.badge.description`);
    if (!Array.isArray(p.modules) || !p.modules.length) { e.push(`${w}.modules: al menos uno`); continue; }
    const moduleIds = new Set();
    for (const [j, m] of p.modules.entries()) {
      const mw = `${w}.modules[${j}]`;
      if (!ID.test(m.id ?? "") || moduleIds.has(m.id)) e.push(`${mw}: id inválido o repetido`);
      moduleIds.add(m.id);
      str(m.title, `${mw}.title`);
      if (!Array.isArray(m.lessons) || !m.lessons.length) { e.push(`${mw}.lessons: al menos una`); continue; }
      for (const id of m.lessons) {
        if (!lessonIds.has(id)) e.push(`${mw}: la lección «${id}» no existe`);
        else if (used.has(id)) e.push(`${mw}: la lección «${id}» ya está en ${used.get(id)}`);
        else used.set(id, p.id);
      }
    }
  }
  for (const id of lessonIds) if (!used.has(id)) e.push(`lección huérfana: «${id}» no está en ningún pathway`);
  if (FORBIDDEN_DOMAIN.test(JSON.stringify(c))) e.push("doctiling.com no es nuestro dominio: usa doctiling.app");
  return e;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../content/academy.json");
  let content;
  try { content = JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (err) { console.error(`content/academy.json no es JSON válido: ${err.message}`); process.exit(1); }
  const errors = validate(content);
  if (errors.length) { for (const x of errors) console.error(`  ✗ ${x}`); console.error(`${errors.length} error(es) en el contenido`); process.exit(1); }
  console.log(`contenido OK: ${content.pathways.length} pathways, ${content.lessons.length} lecciones`);
}
