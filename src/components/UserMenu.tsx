import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth";

/** Spec 002 US3: «Iniciar sesión», or the user's initial with sign-out and delete-account. */
export function UserMenu() {
  const { user, status, requestSignIn, signOut, deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) { setConfirming(false); return; }
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (status !== "ready") return null;
  if (!user) {
    return (
      <button type="button" onClick={() => requestSignIn()} className="text-sm text-muted-ink transition-colors hover:text-ink">
        Iniciar sesión
      </button>
    );
  }
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Cuenta de ${user.name}`}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-pill font-medium text-primary">
        {user.name.trim().charAt(0).toUpperCase() || "?"}
      </button>
      {open && (
        <div className="absolute right-0 top-11 w-64 rounded-xl border border-line bg-card p-2 shadow-xl">
          <div className="px-3 py-2">
            <div className="truncate font-medium">{user.name}</div>
            <div className="truncate text-xs text-muted-ink">{user.email}</div>
          </div>
          <Link to="/mis-certificados" onClick={() => setOpen(false)}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">Mis certificados</Link>
          <button type="button" onClick={() => { setOpen(false); void signOut(); }}
            className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">Cerrar sesión</button>
          {confirming ? (
            <button type="button" onClick={() => { setOpen(false); void deleteAccount(); }}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-alert hover:bg-muted">Sí, borrar cuenta y progreso</button>
          ) : (
            <button type="button" onClick={() => setConfirming(true)}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted-ink hover:bg-muted">Borrar mi cuenta y progreso</button>
          )}
        </div>
      )}
    </div>
  );
}
