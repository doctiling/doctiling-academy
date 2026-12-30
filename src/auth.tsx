import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LEGAL_UPDATED } from "./legalVersion";

/** Spec 002: minimal Google sign-in. The session is an HttpOnly cookie set by `/api/session`. */
export interface User { id: string; email: string; name: string }

type Status = "loading" | "ready" | "offline";

interface SignInRequest { lessonId?: string }

interface AuthApi {
  user: User | null;
  status: Status;
  googleClientId: string | null;
  devLogin: boolean;
  /** Open the sign-in dialog; `lessonId` is the lesson the visitor tried to mark (the wall). */
  signInRequest: SignInRequest | null;
  requestSignIn: (req?: SignInRequest) => void;
  closeSignIn: () => void;
  signInWithGoogle: (credential: string) => Promise<User>;
  signInDev: () => Promise<User>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const noop = async () => { throw new Error("sin AuthProvider"); };
const Ctx = createContext<AuthApi>({
  user: null, status: "offline", googleClientId: null, devLogin: false, signInRequest: null,
  requestSignIn: () => {}, closeSignIn: () => {}, signInWithGoogle: noop, signInDev: noop,
  signOut: async () => {}, deleteAccount: async () => {},
});

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [devLogin, setDevLogin] = useState(false);
  const [signInRequest, setSignInRequest] = useState<SignInRequest | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ user: User | null; googleClientId: string | null; devLogin: boolean }>("/api/session")
      .then((s) => {
        if (!alive) return;
        setUser(s.user);
        setGoogleClientId(s.googleClientId);
        setDevLogin(s.devLogin);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("offline"));
    return () => { alive = false; };
  }, []);

  const signedIn = useCallback((u: User) => { setUser(u); setStatus("ready"); return u; }, []);
  const signInWithGoogle = useCallback(
    (credential: string) => api<{ user: User }>("/api/session", { method: "POST", body: JSON.stringify({ credential, terms: LEGAL_UPDATED }) }).then((r) => signedIn(r.user)),
    [signedIn],
  );
  const signInDev = useCallback(
    () => api<{ user: User }>("/api/session", { method: "POST", body: JSON.stringify({ dev: true, terms: LEGAL_UPDATED }) }).then((r) => signedIn(r.user)),
    [signedIn],
  );
  const signOut = useCallback(async () => { await api("/api/session", { method: "DELETE" }); setUser(null); }, []);
  const deleteAccount = useCallback(async () => { await api("/api/account", { method: "DELETE" }); setUser(null); }, []);
  const requestSignIn = useCallback((req: SignInRequest = {}) => setSignInRequest(req), []);
  const closeSignIn = useCallback(() => setSignInRequest(null), []);

  const value = useMemo(
    () => ({ user, status, googleClientId, devLogin, signInRequest, requestSignIn, closeSignIn, signInWithGoogle, signInDev, signOut, deleteAccount }),
    [user, status, googleClientId, devLogin, signInRequest, requestSignIn, closeSignIn, signInWithGoogle, signInDev, signOut, deleteAccount],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
