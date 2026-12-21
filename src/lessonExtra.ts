import { useEffect, useState } from "react";

/** One lesson's written version, chapters and transcripts (`content/lecciones/<id>.json`, built by
 *  `scripts/import-lecciones.mjs` from the published videos). Loaded per lesson so the bundle stays small;
 *  pre-rendered pages embed theirs in `#lesson-extra` so hydration matches. */
export interface Cue { t: number; text: string }
export interface Chapter { t: number; title: string }
export interface Track { chapters: Chapter[]; transcript: Cue[] }
export type Block =
  | { type: "definition"; kicker: string; term: string; text: string; example: string }
  | { type: "points"; title: string; items: { k: string; v: string }[]; note: string }
  | { type: "compare"; title: string; left: { title: string; items: string[] }; right: { title: string; items: string[] }; win: string; verdict: string }
  | { type: "table"; title: string; cols: string[]; rows: string[][]; caption: string }
  | { type: "code"; title: string; lang: string; file: string; code: string; caption: string }
  | { type: "terminal"; title: string; lines: string[]; caption: string }
  | { type: "mermaid"; title: string; caption: string; code: string }
  | { type: "diagram"; title: string; caption: string; mermaid?: string; nodes: { label: string; sub: string }[]; links: { from: string; to: string; label: string }[] }
  | { type: "recap"; items: string[] };
export interface Section { title: string; t: number; intro: string; text: string[]; blocks: Block[] }
export interface LessonExtra {
  id: string;
  tutorial: Track;
  demo: Track;
  /** Opening paragraphs of the written lesson. */
  intro: string[];
  /** Cover illustration of the written lesson. */
  image: { src: string; alt: string } | null;
  article: Section[];
  pitfalls: { title: string; text: string }[];
  practice: { title: string; text: string }[];
  demoSteps: { t: number; title: string; text: string }[];
}

/** Minutes to read the written lesson (≈ 200 words a minute, prose and blocks, never less than 1). */
export function readingMinutes(x: LessonExtra): number {
  const words: string[] = [];
  const add = (v: unknown): void => {
    if (typeof v === "string") words.push(v);
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === "object") for (const [k, val] of Object.entries(v)) if (k !== "code" && k !== "mermaid" && k !== "src") add(val);
  };
  add([x.intro, x.article, x.pitfalls, x.practice]);
  return Math.max(1, Math.round(words.join(" ").split(/\s+/).length / 200));
}

export const EXTRA_SCRIPT_ID = "lesson-extra";
const cache = new Map<string, LessonExtra>();
const loaders = import.meta.glob<LessonExtra>("../content/lecciones/*.json", { import: "default" });
const loaderFor = (id: string) => loaders[`../content/lecciones/${id}.json`];

export function primeLessonExtras(all: Iterable<LessonExtra>) {
  for (const x of all) cache.set(x.id, x);
}

function fromPage(id: string): LessonExtra | undefined {
  if (typeof document === "undefined") return undefined;
  const el = document.getElementById(EXTRA_SCRIPT_ID);
  if (!el?.textContent) return undefined;
  try {
    const x = JSON.parse(el.textContent) as LessonExtra;
    cache.set(x.id, x);
    return x.id === id ? x : undefined;
  } catch {
    return undefined;
  }
}

export const getLessonExtra = (id: string): LessonExtra | undefined => cache.get(id) ?? fromPage(id);
export const hasLessonExtra = (id: string) => cache.has(id) || !!loaderFor(id);

export function useLessonExtra(id: string): LessonExtra | undefined {
  const [x, setX] = useState(() => getLessonExtra(id));
  useEffect(() => {
    const now = getLessonExtra(id);
    if (now) { setX(now); return; }
    setX(undefined);
    let live = true;
    loaderFor(id)?.().then((d) => { cache.set(id, d); if (live) setX(d); });
    return () => { live = false; };
  }, [id]);
  return x?.id === id ? x : undefined;
}

export const clock = (t: number) => {
  const s = Math.floor(t);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
