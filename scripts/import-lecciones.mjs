#!/usr/bin/env node
// Builds content/lecciones/<id>.json — the written lesson, chapters and transcripts — from the video scripts
// in the marketing repo (guiones + subtitles actually published on YouTube). Run by hand after a video changes:
//   node scripts/import-lecciones.mjs [path/to/marketing/piezas/videos/academia]
// The written lesson reuses what the video shows on screen (definitions, lists, comparisons, tables, code and
// real outputs), never new claims.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.resolve(process.argv[2] ?? path.join(root, "../marketing/piezas/videos/academia"));
const out = path.join(root, "content/lecciones");
const academy = JSON.parse(fs.readFileSync(path.join(root, "content/academy.json"), "utf8"));
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const toSec = (s) => { const [h, m, r] = s.split(":"); const [x, ms] = r.split(","); return +h * 3600 + +m * 60 + +x + +ms / 1000; };
function srt(file) {
  return fs.readFileSync(file, "utf8").trim().split(/\r?\n\r?\n/).map((b) => {
    const l = b.split(/\r?\n/);
    const [a] = l[1].split(" --> ");
    return { t: toSec(a), text: l.slice(2).join(" ").trim() };
  });
}
/** Cues → sentences (a sentence starts where its first cue starts). */
function sentences(cues) {
  const res = [];
  let cur = null;
  for (const c of cues) {
    if (!cur) cur = { t: Math.floor(c.t * 10) / 10, text: c.text };
    else cur.text += ` ${c.text}`;
    if (/[.?!…]["»)]?$/.test(c.text)) { res.push(cur); cur = null; }
  }
  if (cur) res.push(cur);
  return res;
}
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9ñ]/g, "");
/** Start time of each narration, aligning the scripts' text against the published subtitles by length. */
function align(says, cues) {
  const lens = cues.map((c) => norm(c.text).length);
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  const sayLens = says.map((s) => norm(s).length);
  const sayTotal = sayLens.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return sayLens.map((n) => {
    const target = (acc / sayTotal) * total;
    acc += n;
    let run = 0;
    for (let i = 0; i < cues.length; i++) { if (run >= target - 2) return cues[i].t; run += lens[i]; }
    return cues.at(-1).t;
  });
}
const chapters = (file) => fs.readFileSync(file, "utf8").trim().split("\n").map((l) => {
  const m = l.match(/^(\d+):(\d+)\s+(.+)$/);
  return { t: +m[1] * 60 + +m[2], title: m[3].trim() };
});
const kv = (s) => { const [k, ...v] = String(s).split("::"); return v.length ? { k: k.trim(), v: v.join("::").trim() } : { k: "", v: k.trim() }; };

function block(v, diagrams) {
  switch (v.type) {
    case "definition": return { type: "definition", kicker: v.kicker ?? "", term: v.term, text: v.text, example: v.example ?? "" };
    case "points": return { type: "points", title: v.title ?? "", items: v.items.map(kv), note: v.note ?? "" };
    case "compare": return { type: "compare", title: v.title ?? "", left: v.left, right: v.right, win: v.win ?? "", verdict: v.verdict ?? "" };
    case "table": return { type: "table", title: v.title ?? "", cols: v.cols, rows: v.rows, caption: v.caption ?? "" };
    case "code": return { type: "code", title: v.title ?? "", lang: v.lang ?? "", file: v.file ?? "", code: v.code, caption: v.caption ?? "" };
    case "terminal": return { type: "terminal", title: v.title ?? "", lines: v.lines, caption: v.caption ?? "" };
    case "diagram": {
      const d = diagrams?.[v.ref];
      if (!d) return null;
      const byId = Object.fromEntries(d.nodes.map((n) => [n.id, n]));
      const edges = [...d.edges].sort((a, b) => (a.step ?? 99) - (b.step ?? 99));
      const q = (t) => String(t).replace(/"/g, "'");
      const ids = Object.fromEntries(d.nodes.map((n, i) => [n.id, `n${i}`]));
      const shape = (n) => { const t = q(n.label) + (n.sub ? `<br/>${q(n.sub)}` : ""); return n.kind === "model" ? `("${t}")` : n.kind === "index" ? `[("${t}")]` : n.kind === "user" ? `(["${t}"])` : `["${t}"]`; };
      const mermaid = ["flowchart LR",
        ...d.nodes.map((n) => `  ${ids[n.id]}${shape(n)}`),
        ...edges.map((e) => `  ${ids[e.from]} -->${e.label ? `|"${q(e.label)}"|` : ""} ${ids[e.to]}`)].join("\n");
      return {
        type: "diagram", title: v.title ?? "", caption: v.caption ?? "", mermaid,
        nodes: d.nodes.map((n) => ({ label: n.label, sub: n.sub ?? "" })),
        links: edges.map((e) => ({ from: byId[e.from]?.label ?? e.from, to: byId[e.to]?.label ?? e.to, label: e.label ?? "" })),
      };
    }
    case "recap": return { type: "recap", items: v.items };
    default: return null;
  }
}
const key = (b) => (b.type === "diagram" ? `d:${JSON.stringify(b.nodes)}` : b.type === "points" ? `p:${b.title}` : JSON.stringify(b));

let n = 0;
fs.mkdirSync(out, { recursive: true });
for (const l of academy.lessons) {
  const g = read(path.join(src, "guiones", `${l.id}.json`));
  const starts = read(path.join(src, "salidas", `${l.id}.tiempos.json`)).starts;
  const sections = [];
  const lastRecap = g.beats.findLastIndex((b) => b.view?.type === "recap");
  let sec = null;
  g.beats.forEach((b, i) => {
    const v = b.view ?? {};
    if (["cover", "agenda", "quiz", "end", "doctiling"].includes(v.type)) return;
    if (b.section && b.section !== "Introducción" && b.section !== "Repaso" && b.section !== "Así lo hace Doctiling") {
      sec = { title: b.section, t: Math.floor(starts[i] ?? 0), intro: "", blocks: [] };
      sections.push(sec);
    }
    if (!sec) { sec = { title: "El problema", t: Math.floor(starts[i] ?? 0), intro: "", blocks: [] }; sections.push(sec); }
    if (v.type === "step") { sec.intro = v.text; return; }
    // Only the closing recap is its own section; a recap mid-video stays in the section it sums up.
    if (v.type === "recap" && i === lastRecap) { sections.push(sec = { title: "En resumen", t: Math.floor(starts[i] ?? 0), intro: "", blocks: [] }); }
    const bl = block(v, g.diagrams);
    if (!bl) return;
    const last = sec.blocks.at(-1);
    if (last && key(last) === key(bl)) sec.blocks[sec.blocks.length - 1] = bl; // progressive reveal: keep the full one
    else sec.blocks.push(bl);
  });

  const tut = { chapters: chapters(path.join(src, "salidas", `${l.id}.capitulos.txt`)), transcript: sentences(srt(path.join(src, "salidas", `${l.id}.srt`))) };

  const a = read(path.join(src, "anexos/guiones", `${l.id}.json`));
  const acues = srt(path.join(src, "anexos/salidas", `${l.id}.srt`));
  const at = align(a.beats.map((b) => b.say), acues);
  const steps = a.beats.map((b, i) => ({ t: Math.floor(at[i]), title: b.label ?? (b.card === "intro" ? "Introducción" : b.card === "end" ? "Cierre" : ""), text: b.say }))
    .filter((s) => s.title && s.title !== "Cierre");
  const demo = { chapters: steps.map(({ t, title }) => ({ t, title })), transcript: sentences(acues) };
  const demoSteps = steps.filter((s) => s.title !== "Introducción");

  // Prose written for reading (content/explicaciones/<id>.json, edited by hand from the same narration).
  const ex = path.join(root, "content/explicaciones", `${l.id}.json`);
  const prose = fs.existsSync(ex) ? read(ex) : { intro: [], sections: {} };
  const article = sections.filter((s) => s.blocks.length || s.intro).map((s) => ({
    ...s,
    text: [...(prose.sections?.[s.title] ?? []), ...(prose.deepen?.[s.title] ?? [])],
    blocks: [...s.blocks, ...(prose.diagrams?.[s.title] ?? []).map((m) => ({ type: "mermaid", title: m.title, caption: m.caption ?? "", code: m.mermaid }))],
  }));
  const img = path.join(root, "public/img/lecciones", `${l.id}.webp`);
  const image = fs.existsSync(img) && prose.image ? { src: `/img/lecciones/${l.id}.webp`, alt: prose.image.alt } : null;
  const data = { id: l.id, tutorial: tut, demo, intro: prose.intro ?? [], image, article, pitfalls: prose.pitfalls ?? [], practice: prose.practice ?? [], demoSteps };
  fs.writeFileSync(path.join(out, `${l.id}.json`), JSON.stringify(data, null, 1) + "\n");
  n++;
}
console.log(`${n} lecciones escritas en content/lecciones/`);
