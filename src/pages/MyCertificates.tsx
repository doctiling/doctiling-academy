import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth";
import { pathways } from "../content";
import { certificateUrl, myCertificates, type Certificate } from "../exam";

/** Spec 003 US6: the person's certificates, and the pathways still to certify. */
export function MyCertificates() {
  const { user, status, requestSignIn } = useAuth();
  const [certs, setCerts] = useState<Certificate[] | null>(null);
  useEffect(() => {
    if (!user) return;
    myCertificates().then((r) => setCerts(r.certificates)).catch(() => setCerts([]));
  }, [user]);

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold">Mis certificados</h1>
      {status !== "ready" ? (
        <p className="mt-6 text-muted-ink">Cargando…</p>
      ) : !user ? (
        <div className="mt-6 rounded-2xl border border-line bg-card p-6">
          <p>Inicia sesión para ver tus certificados.</p>
          <button type="button" onClick={() => requestSignIn()} className="mt-4 rounded-full bg-primary px-5 py-2.5 font-medium text-primary-ink">Iniciar sesión</button>
        </div>
      ) : certs === null ? (
        <p className="mt-6 text-muted-ink">Cargando…</p>
      ) : (
        <>
          {certs.length === 0 && <p className="mt-6 text-muted-ink">Todavía no tienes certificados. Completa una ruta y aprueba su examen final.</p>}
          <ul className="mt-6 grid gap-3">
            {certs.map((c) => (
              <li key={c.code} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-5">
                <div>
                  <p className="font-medium">{c.pathwayTitle}</p>
                  <p className="text-sm text-muted-ink">{c.name} · {new Date(c.issuedAt).toLocaleDateString("es", { dateStyle: "long" })} · código {c.code}</p>
                </div>
                <a href={certificateUrl(c.code)} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink">Ver certificado</a>
              </li>
            ))}
          </ul>
          <h2 className="mt-10 font-display text-xl font-semibold">Rutas por certificar</h2>
          <ul className="mt-3 grid gap-2">
            {pathways.filter((p) => !certs.some((c) => c.pathwayId === p.id)).map((p) => (
              <li key={p.id}><Link to={`/rutas/${p.id}#examen`} className="text-primary underline underline-offset-4">{p.title}</Link></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
