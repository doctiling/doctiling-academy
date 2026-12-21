/**
 * Anonymous reading counters (stored in our own Turso, table lesson_events): per day, lesson and event, a number.
 * No user, no cookie, no IP — just «lesson X, event Y, day Z, +1». Page views come from Vercel Web Analytics.
 * Each event counts once per lesson per page load.
 */
export const EVENTS = [
  "vista", // the lesson page was opened
  "escrita_mitad", // the written lesson was read to its middle section
  "escrita_final", // …and to its end («Practica»)
  "boton_leer", // «Leer la lección» / side panel / end-of-video link was used
  "pestana_resumen",
  "pestana_demo",
  "pestana_recursos",
  "tutorial_visto", // the tutorial was watched (≥ 90 %)
  "clip_previa", // a timestamp preview card was opened in the written lesson
] as const;
export type LessonEvent = (typeof EVENTS)[number];

const sent = new Set<string>();

export function track(lesson: string, event: LessonEvent): void {
  const key = `${lesson}:${event}`;
  if (sent.has(key) || typeof window === "undefined") return;
  sent.add(key);
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lesson, event }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* counting never breaks the page */ }
}

/** Tests: start from zero. */
export const resetTracked = () => sent.clear();
