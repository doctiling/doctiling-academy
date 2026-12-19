import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** FR-005: progress lives only in this browser. No accounts in v1. */
export const STORAGE_KEY = "academy.progress.v1";

interface Stored { done: string[] }

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = "__academy_probe__";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function readDone(): Set<string> {
  const s = storage();
  if (!s) return new Set();
  try {
    const parsed = JSON.parse(s.getItem(STORAGE_KEY) ?? "null") as Stored | null;
    return new Set(Array.isArray(parsed?.done) ? parsed.done.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function writeDone(done: Set<string>): void {
  storage()?.setItem(STORAGE_KEY, JSON.stringify({ done: [...done] } satisfies Stored));
}

interface ProgressApi {
  done: Set<string>;
  isDone: (id: string) => boolean;
  toggle: (id: string) => void;
  ready: boolean;
}

const Ctx = createContext<ProgressApi>({ done: new Set(), isDone: () => false, toggle: () => {}, ready: false });

export function ProgressProvider({ children }: { children: ReactNode }) {
  // Starts empty on server and client alike; read after mount so hydration matches the pre-rendered HTML.
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDone(readDone());
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) setDone(readDone()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback((id: string) => {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      writeDone(next);
      return next;
    });
  }, []);

  const api = useMemo(() => ({ done, isDone: (id: string) => done.has(id), toggle, ready }), [done, toggle, ready]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);

export function pathwayProgress(lessonIds: string[], done: Set<string>) {
  const completed = lessonIds.filter((id) => done.has(id)).length;
  const total = lessonIds.length;
  return {
    completed,
    total,
    percent: total ? Math.round((completed / total) * 100) : 0,
    nextId: lessonIds.find((id) => !done.has(id)),
    earned: total > 0 && completed === total,
  };
}
