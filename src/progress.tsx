import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, useAuth } from "./auth";
import { lessonsOf, pathwayOf } from "./content";

/** Without a session, progress lives in this browser (001 FR-005); with one, in the account (002 FR-006). */
export const STORAGE_KEY = "academy.progress.v1";

/** 002 FR-001: lessons a visitor can complete per pathway before signing in. */
export const FREE_LESSONS_PER_PATHWAY = 2;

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

function clearLocal(): void {
  storage()?.removeItem(STORAGE_KEY);
}

/** The wall: marking `id` needs a session when its pathway already has the free lessons done. */
export function needsSignIn(id: string, done: Set<string>, signedIn: boolean): boolean {
  if (signedIn || done.has(id)) return false;
  const p = pathwayOf(id);
  if (!p) return false;
  return lessonsOf(p).filter((l) => done.has(l.id)).length >= FREE_LESSONS_PER_PATHWAY;
}

interface ProgressApi {
  done: Set<string>;
  isDone: (id: string) => boolean;
  /** Would marking this lesson open the sign-in dialog? */
  isLocked: (id: string) => boolean;
  toggle: (id: string) => void;
  ready: boolean;
}

const Ctx = createContext<ProgressApi>({ done: new Set(), isDone: () => false, isLocked: () => false, toggle: () => {}, ready: false });

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user, signInRequest, requestSignIn } = useAuth();
  // Starts empty on server and client alike; read after mount so hydration matches the pre-rendered HTML.
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [ready, setReady] = useState(false);
  const pending = useRef<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId) return;
    setDone(readDone());
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) setDone(readDone()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [userId]);

  // Signing in: what was done in this browser (plus the lesson that hit the wall) moves to the account.
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const merge = readDone();
    if (pending.current) merge.add(pending.current);
    pending.current = null;
    api<{ done: string[] }>("/api/progress", { method: "POST", body: JSON.stringify({ done: [...merge] }) })
      .then((r) => {
        if (!alive) return;
        clearLocal();
        setDone(new Set(r.done));
        setReady(true);
      })
      .catch(() => alive && setReady(true));
    return () => { alive = false; };
  }, [userId]);

  // The dialog closed without signing in: forget the lesson that was waiting.
  useEffect(() => { if (!signInRequest && !userId) pending.current = null; }, [signInRequest, userId]);

  const toggle = useCallback((id: string) => {
    const marking = !done.has(id);
    if (marking && needsSignIn(id, done, !!userId)) {
      pending.current = id;
      requestSignIn({ lessonId: id });
      return;
    }
    const next = new Set(done);
    if (marking) next.add(id); else next.delete(id);
    setDone(next);
    if (!userId) { writeDone(next); return; }
    api<{ done: string[] }>("/api/progress", { method: "PUT", body: JSON.stringify({ id, done: marking }) })
      .then((r) => setDone(new Set(r.done)))
      .catch(() => setDone(done)); // revert what the screen showed
  }, [done, userId, requestSignIn]);

  const api_ = useMemo(
    () => ({ done, isDone: (id: string) => done.has(id), isLocked: (id: string) => needsSignIn(id, done, !!userId), toggle, ready }),
    [done, toggle, ready, userId],
  );
  return <Ctx.Provider value={api_}>{children}</Ctx.Provider>;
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
