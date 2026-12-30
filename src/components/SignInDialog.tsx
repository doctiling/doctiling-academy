import { Link } from "react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth";
import { FREE_LESSONS_PER_PATHWAY } from "../progress";
import { pathwayOf } from "../content";
import { privacy, terms } from "../legal";

interface GoogleId {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: "popup" }) => void;
  renderButton: (el: HTMLElement, o: Record<string, string | number>) => void;
}
declare global { interface Window { google?: { accounts: { id: GoogleId } } } }

const GIS_SRC = "https://accounts.google.com/gsi/client";
let gisLoading: Promise<void> | null = null;

/** Google Identity Services, loaded only when the dialog opens. */
function loadGis(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  gisLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GIS_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { gisLoading = null; reject(new Error("no cargó Google")); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

/** Spec 002 US1/US2: «Guarda tu avance». Opens at the wall or from the header. */
export function SignInDialog() {
  const { signInRequest, closeSignIn, googleClientId, devLogin, status, signInWithGoogle, signInDev } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLDivElement>(null);
  const open = signInRequest !== null;
  const pathway = signInRequest?.lessonId ? pathwayOf(signInRequest.lessonId) : undefined;

  useEffect(() => { if (open) setError(null); }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeSignIn(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeSignIn]);

  useEffect(() => {
    if (!open || !googleClientId || !button.current) return;
    let alive = true;
    loadGis()
      .then(() => {
        if (!alive || !button.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          ux_mode: "popup",
          callback: ({ credential }) => {
            setBusy(true);
            signInWithGoogle(credential)
              .then(() => closeSignIn())
              .catch(() => setError("No pudimos iniciar tu sesión con Google. Inténtalo de nuevo."))
              .finally(() => setBusy(false));
          },
        });
        window.google.accounts.id.renderButton(button.current, {
          theme: "filled_black", size: "large", shape: "pill", text: "continue_with", locale: "es", width: 280,
        });
      })
      .catch(() => alive && setError("No se pudo cargar el inicio de sesión de Google."));
    return () => { alive = false; };
  }, [open, googleClientId, signInWithGoogle, closeSignIn]);

  if (!open) return null;

  const dev = () => {
    setBusy(true);
    signInDev().then(() => closeSignIn()).catch(() => setError("No se pudo iniciar la sesión de prueba.")).finally(() => setBusy(false));
  };
  const unavailable = status === "offline" || (status === "ready" && !googleClientId && !devLogin);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-5 backdrop-blur-sm" onClick={closeSignIn}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        className="glow-bg w-full max-w-md rounded-2xl border border-line p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="signin-title" className="font-display text-2xl font-semibold">Guarda tu avance</h2>
        <p className="mt-3 text-muted-ink">
          {pathway
            ? <>Ya completaste {FREE_LESSONS_PER_PATHWAY} lecciones de «{pathway.title}». Entra para seguir marcando tu ruta; lo que llevas pasa a tu cuenta.</>
            : <>Entra para guardar tu ruta y verla en cualquier equipo.</>}
        </p>
        <p className="mt-2 text-sm text-muted-ink">Las lecciones y los videos siguen abiertos para todos.</p>

        <div className="mt-6 flex min-h-11 flex-col items-start gap-3">
          {googleClientId && status === "ready" && <div ref={button} data-testid="google-button" />}
          {devLogin && (
            <button type="button" onClick={dev} disabled={busy}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-medium hover:border-primary disabled:opacity-60">
              Entrar como estudiante de prueba (solo local)
            </button>
          )}
          {unavailable && <p role="alert" className="text-sm text-alert">El inicio de sesión no está disponible ahora. Lo que llevas sigue guardado en este navegador.</p>}
          {error && <p role="alert" className="text-sm text-alert">{error} Lo que llevas sigue guardado en este navegador.</p>}
        </div>

        <p className="mt-6 text-xs text-muted-ink">
          Al entrar aceptas los <Link to={terms.path} target="_blank" className="underline underline-offset-2 hover:text-ink">Términos y condiciones</Link> y
          autorizas el tratamiento de tus datos según la <Link to={privacy.path} target="_blank" className="underline underline-offset-2 hover:text-ink">política de privacidad</Link>.
        </p>
        <div className="mt-3 flex items-center justify-between gap-4 text-xs text-muted-ink">
          <span>Guardamos tu nombre, correo, las lecciones que completas y, si presentas el examen final, tus respuestas y tu certificado. Nada más.</span>
          <button type="button" onClick={closeSignIn} className="shrink-0 text-sm hover:text-ink">Ahora no</button>
        </div>
      </div>
    </div>
  );
}
