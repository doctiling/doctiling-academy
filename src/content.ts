import raw from "../content/academy.json";

export type Level = "basico" | "intermedio" | "avanzado";
export type Accent = "sage" | "sand" | "navy" | "alert";

export interface Concept { term: string; text: string }
export interface Resource { title: string; url: string }
export interface Quiz { question: string; options: string[]; answer: number; explanation: string }
export interface Lesson {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  videoId: string | null;
  /** Anexo: demo en vivo en Doctiling. */
  demoVideoId?: string | null;
  concepts: Concept[];
  doctiling: { text: string; path: string };
  resources: Resource[];
  quiz?: Quiz | null;
  requires: string[];
}
export interface Module { id: string; title: string; lessons: string[] }
export interface Pathway {
  id: string;
  title: string;
  tagline: string;
  level: Level;
  accent: Accent;
  badge: { name: string; description: string };
  modules: Module[];
}
export interface Site {
  name: string;
  url: string;
  tagline: string;
  description: string;
  productUrl: string;
  youtube?: string;
}
export interface Academy { site: Site; pathways: Pathway[]; lessons: Lesson[] }

export const academy = raw as Academy;
export const site = academy.site;
export const pathways = academy.pathways;

const lessonById = new Map(academy.lessons.map((l) => [l.id, l]));
const pathwayByLesson = new Map<string, Pathway>();
for (const p of pathways) for (const m of p.modules) for (const id of m.lessons) pathwayByLesson.set(id, p);

export const getLesson = (id: string) => lessonById.get(id);
export const getPathway = (id: string) => pathways.find((p) => p.id === id);
export const pathwayOf = (lessonId: string) => pathwayByLesson.get(lessonId);

export function lessonsOf(p: Pathway): Lesson[] {
  return p.modules.flatMap((m) => m.lessons.map((id) => lessonById.get(id)!));
}

export function moduleOf(p: Pathway, lessonId: string): Module | undefined {
  return p.modules.find((m) => m.lessons.includes(lessonId));
}

export function neighbors(lessonId: string): { prev?: Lesson; next?: Lesson } {
  const p = pathwayOf(lessonId);
  if (!p) return {};
  const list = lessonsOf(p);
  const i = list.findIndex((l) => l.id === lessonId);
  return { prev: list[i - 1], next: list[i + 1] };
}

export const minutesOf = (p: Pathway) => lessonsOf(p).reduce((s, l) => s + l.minutes, 0);
export const totalLessons = academy.lessons.length;
export const totalMinutes = academy.lessons.reduce((s, l) => s + l.minutes, 0);

export const LEVEL_LABEL: Record<Level, string> = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" };

/** CSS color per accent; values are palette tokens (see src/styles.css). */
export const ACCENT_COLOR: Record<Accent, string> = {
  sage: "var(--color-primary)",
  sand: "var(--color-sand)",
  navy: "var(--color-navy-soft)",
  alert: "var(--color-alert)",
};

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Link to the product with UTM (FR-008): utm_source=academy. */
export function productLink(campaign: string, medium: string, path = ""): string {
  const url = new URL(path || "/", site.productUrl);
  url.searchParams.set("utm_source", "academy");
  url.searchParams.set("utm_medium", medium);
  url.searchParams.set("utm_campaign", campaign);
  return url.toString();
}

/** Personal pages: pre-rendered so they load, kept out of the sitemap (spec 003). */
export function appRoutes(): string[] {
  return [...pathways.map((p) => `/rutas/${p.id}/examen`), "/mis-certificados"];
}

/** Every route of the site, in sitemap order (prerender + tests). */
export function allRoutes(): string[] {
  return ["/", ...pathways.map((p) => `/rutas/${p.id}`), ...pathways.flatMap((p) => lessonsOf(p).map((l) => `/lecciones/${l.id}`)), "/terminos", "/privacidad"];
}
