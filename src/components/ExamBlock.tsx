import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth";
import { getLesson, type Pathway } from "../content";
import { certificateUrl, examStatus, whenText, type ExamStatus } from "../exam";
import { useProgress } from "../progress";

/** Spec 003 US1/US6: the pathway's final exam and certificate, as far as the person has got. */
export function ExamBlock({ pathway }: { pathway: Pathway }) {
  const { user, status: auth, requestSignIn } = useAuth();
  const { done } = useProgress();
  const [st, setSt] = useState<ExamStatus | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!user) { setSt(null); return; }
    let alive = true;
    examStatus(pathway.id).then((s) => alive && setSt(s)).catch(() => alive && setError(true));
    return () => { alive = false; };
  }, [user, pathway.id, done]);

  let body;
  if (auth !== "ready") body = null;
  else if (!user) {
    body = (
      <>
        <p className="text-muted-ink">Termina la ruta, presenta un examen corto y recibe un certificado con tu nombre que cualquiera puede verificar.</p>
        <button type="button" onClick={() => requestSignIn()} className="mt-4 rounded-full bg-primary px-5 py-2.5 font-medium text-primary-ink">Inicia sesión para presentarlo</button>
      </>
    );
  } else if (error) body = <p className="text-muted-ink">No pudimos consultar tu examen. Recarga la página para intentarlo de nuevo.</p>;
  else if (!st) body = <p className="text-muted-ink">Cargando…</p>;
  else if (st.certificate) {
    body = (
      <>
        <p>Aprobaste el examen y tu certificado está emitido a nombre de <b>{st.certificate.name}</b>.</p>
        <a href={certificateUrl(st.certificate.code)} className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-medium text-primary-ink">Ver mi certificado</a>
      </>
    );
  } else if (st.passed) {
    body = (
      <>
        <p>Aprobaste el examen{st.last ? ` (${st.last.correct} de ${st.last.total})` : ""}. Falta emitir tu certificado.</p>
        <Link to={`/rutas/${pathway.id}/examen`} className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-medium text-primary-ink">Emitir mi certificado</Link>
      </>
    );
  } else if (st.missing.length) {
    body = (
      <>
        <p className="text-muted-ink">
          Se habilita al completar todas las lecciones de la ruta. Te {st.missing.length === 1 ? "falta 1 lección" : `faltan ${st.missing.length} lecciones`}:
        </p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {st.missing.map((id) => (
            <li key={id}><Link to={`/lecciones/${id}`} className="inline-block rounded-full border border-line px-3 py-1 hover:border-primary">{getLesson(id)?.title ?? id}</Link></li>
          ))}
        </ul>
      </>
    );
  } else if (st.open) {
    body = (
      <>
        <p>Tienes un intento en curso: el reloj sigue corriendo.</p>
        <Link to={`/rutas/${pathway.id}/examen`} className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-medium text-primary-ink">Continuar el examen</Link>
      </>
    );
  } else if (st.nextAttemptAt) {
    body = (
      <>
        <p>Tu último intento: {st.last?.correct} de {st.last?.total}. Necesitas {st.passPercent} % para aprobar.</p>
        <p className="mt-1 text-muted-ink">Puedes volver a presentarlo desde el {whenText(st.nextAttemptAt)}. Mientras tanto, repasa:</p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {st.last?.review.map((id) => (
            <li key={id}><Link to={`/lecciones/${id}#leccion-escrita`} className="inline-block rounded-full border border-line px-3 py-1 hover:border-primary">{getLesson(id)?.title ?? id}</Link></li>
          ))}
        </ul>
      </>
    );
  } else {
    body = (
      <>
        <p>
          {st.size} preguntas · {st.minutes} minutos · apruebas con {st.passPercent} %. Si no apruebas, puedes reintentar a las 24 horas.
        </p>
        <Link to={`/rutas/${pathway.id}/examen`} className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-medium text-primary-ink">Presentar el examen final</Link>
      </>
    );
  }

  return (
    <section aria-labelledby="examen-final" className="rounded-2xl border border-line bg-card p-6" data-testid="exam-block">
      <p className="text-xs font-medium uppercase tracking-wider text-primary">Examen final y certificado</p>
      <h2 id="examen-final" className="mt-1 font-display text-2xl font-semibold">Certifica lo que aprendiste</h2>
      <div className="mt-3">{body}</div>
      <p className="mt-4 text-sm text-muted-ink">📖 El examen se basa en las <b className="text-ink">lecciones escritas</b> de la ruta: los ejemplos, las tablas y los errores comunes que explica cada una.</p>
    </section>
  );
}
