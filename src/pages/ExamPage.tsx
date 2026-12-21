import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useAuth } from "../auth";
import { getLesson, getPathway } from "../content";
import {
  certificateUrl, examStatus, issueCertificate, saveAnswers, startExam, submitExam, whenText,
  type ExamAttempt, type ExamResult, type ExamStatus,
} from "../exam";
import { NotFound } from "./NotFound";

type Phase =
  | { k: "loading" }
  | { k: "intro"; st: ExamStatus }
  | { k: "taking"; a: ExamAttempt }
  | { k: "result"; r: ExamResult; st: ExamStatus };

const btn = "rounded-full px-5 py-2.5 font-medium transition";
const primary = `${btn} bg-primary text-primary-ink hover:brightness-110 disabled:opacity-50`;
const ghost = `${btn} border border-line hover:border-primary disabled:opacity-40`;

/** Spec 003 US1–US3: the pathway's final exam, its result and issuing the certificate. */
export function ExamPage() {
  const { id = "" } = useParams();
  const p = getPathway(id);
  const { user, status: auth, requestSignIn } = useAuth();
  const [phase, setPhase] = useState<Phase>({ k: "loading" });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const st = await examStatus(id);
      // An attempt in course resumes straight away (the clock is on the server).
      if (st.open && !st.passed) setPhase({ k: "taking", a: (await startExam(id)).attempt });
      else setPhase({ k: "intro", st });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => { if (user) void load(); }, [user, load]);

  if (!p) return <NotFound />;
  const frame = (children: React.ReactNode) => (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <nav aria-label="Migas" className="text-sm text-muted-ink">
        <Link to="/" className="hover:text-ink">Academia</Link> / <Link to={`/rutas/${p.id}`} className="hover:text-ink">{p.title}</Link> / Examen final
      </nav>
      <h1 className="mt-4 font-display text-3xl font-semibold">Examen final: {p.title}</h1>
      {error && <p role="alert" className="mt-6 rounded-xl border border-alert p-4 text-sm">{error}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );

  if (auth !== "ready") return frame(<p className="text-muted-ink">Cargando…</p>);
  if (!user) {
    return frame(
      <div className="rounded-2xl border border-line bg-card p-6">
        <p>El examen y el certificado necesitan tu cuenta: así el certificado sale a tu nombre.</p>
        <button type="button" onClick={() => requestSignIn()} className={`mt-4 ${primary}`}>Iniciar sesión</button>
      </div>,
    );
  }
  if (phase.k === "loading") return frame(<p className="text-muted-ink">Cargando…</p>);
  if (phase.k === "taking") {
    return frame(<Taking a={phase.a} onDone={(r, st) => setPhase({ k: "result", r, st })} onError={setError} />);
  }
  if (phase.k === "result") return frame(<Result r={phase.r} st={phase.st} pathwayId={p.id} />);

  const st = phase.st;
  if (st.passed) return frame(<Result r={st.last!} st={st} pathwayId={p.id} />);
  if (st.missing.length) {
    return frame(
      <div className="rounded-2xl border border-line bg-card p-6">
        <p>Se habilita al completar todas las lecciones de la ruta. Te faltan {st.missing.length}.</p>
        <Link to={`/rutas/${p.id}`} className={`mt-4 inline-block ${ghost}`}>Volver a la ruta</Link>
      </div>,
    );
  }
  if (st.nextAttemptAt) {
    return frame(
      <div className="rounded-2xl border border-line bg-card p-6">
        <p>Podrás volver a presentarlo desde el {whenText(st.nextAttemptAt)}.</p>
        <Link to={`/rutas/${p.id}`} className={`mt-4 inline-block ${ghost}`}>Volver a la ruta</Link>
      </div>,
    );
  }
  return frame(
    <div className="rounded-2xl border border-line bg-card p-6">
      <ul className="grid gap-2 text-muted-ink">
        <li>• <b className="text-ink">{st.size} preguntas</b> de opción múltiple sobre las lecciones de la ruta: lo que explican sus <b className="text-ink">lecciones escritas</b>.</li>
        <li>• <b className="text-ink">{st.minutes} minutos</b>. Al acabarse el tiempo se corrige lo que respondiste.</li>
        <li>• Apruebas con <b className="text-ink">{st.passPercent} %</b>. Si no, puedes reintentar a las 24 horas.</li>
        <li>• Puedes volver atrás y cambiar respuestas antes de entregar. Si recargas, retomas el mismo intento.</li>
      </ul>
      <button
        type="button"
        className={`mt-6 ${primary}`}
        onClick={async () => {
          try { setPhase({ k: "taking", a: (await startExam(p.id)).attempt }); } catch (e) { setError((e as Error).message); }
        }}
      >
        Comenzar el examen
      </button>
    </div>,
  );
}

function Taking({ a, onDone, onError }: { a: ExamAttempt; onDone: (r: ExamResult, st: ExamStatus) => void; onError: (m: string) => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>(a.answers);
  const [i, setI] = useState(() => Math.max(0, a.questions.findIndex((q) => a.answers[q.id] === undefined)));
  const [sending, setSending] = useState(false);
  const skew = useRef(a.now - Date.now());
  const [left, setLeft] = useState(a.deadlineAt - a.now);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submit = useCallback(async () => {
    setSending(true);
    try {
      const r = await submitExam(a.pathway, a.id, answersRef.current);
      onDone(r.result, r.status);
    } catch (e) {
      onError((e as Error).message);
      setSending(false);
    }
  }, [a.id, a.pathway, onDone, onError]);

  useEffect(() => {
    const t = setInterval(() => {
      const ms = a.deadlineAt - (Date.now() + skew.current);
      setLeft(ms);
      if (ms <= 0) { clearInterval(t); void submit(); }
    }, 1000);
    return () => clearInterval(t);
  }, [a.deadlineAt, submit]);

  const q = a.questions[i];
  const answered = Object.keys(answers).length;
  const pick = (opt: number) => {
    const next = { ...answers, [q.id]: opt };
    setAnswers(next);
    saveAnswers(a.pathway, a.id, next).catch(() => {}); // the submit sends them all again
  };
  const mm = Math.max(0, Math.floor(left / 60000));
  const ss = Math.max(0, Math.floor((left % 60000) / 1000));

  return (
    <div>
      <div className="flex items-center justify-between gap-4 text-sm text-muted-ink">
        <span>Pregunta {i + 1} de {a.questions.length} · {answered} respondidas</span>
        <span role="timer" aria-label="Tiempo restante" className={left < 5 * 60000 ? "font-semibold text-alert" : ""}>
          ⏱ {mm}:{String(ss).padStart(2, "0")}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(answered / a.questions.length) * 100}%` }} />
      </div>

      <fieldset className="mt-8 rounded-2xl border border-line bg-card p-6" key={q.id}>
        <legend className="sr-only">Pregunta {i + 1}</legend>
        <p className="text-lg font-medium leading-relaxed">{q.question}</p>
        <p className="mt-1 text-xs text-muted-ink">Lección: {getLesson(q.lesson)?.title}</p>
        <div className="mt-5 grid gap-3">
          {q.options.map((o, j) => (
            <label key={j} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${answers[q.id] === j ? "border-primary bg-pill" : "border-line hover:border-primary"}`}>
              <input type="radio" name={q.id} checked={answers[q.id] === j} onChange={() => pick(j)} className="mt-1 accent-[var(--color-primary)]" />
              <span>{o}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className={ghost} disabled={i === 0} onClick={() => setI(i - 1)}>← Anterior</button>
        {i < a.questions.length - 1 ? (
          <button type="button" className={primary} onClick={() => setI(i + 1)}>Siguiente →</button>
        ) : (
          <button type="button" className={primary} disabled={sending} onClick={() => void submit()}>
            {sending ? "Entregando…" : answered < a.questions.length ? `Entregar (${a.questions.length - answered} sin responder)` : "Entregar"}
          </button>
        )}
      </div>
      <nav aria-label="Ir a una pregunta" className="mt-6 flex flex-wrap gap-1.5">
        {a.questions.map((x, j) => (
          <button key={x.id} type="button" onClick={() => setI(j)} aria-current={j === i ? "step" : undefined}
            aria-label={`Pregunta ${j + 1}${answers[x.id] !== undefined ? ", respondida" : ""}`}
            className={`h-8 w-8 rounded-lg text-xs ${j === i ? "ring-2 ring-primary" : ""} ${answers[x.id] !== undefined ? "bg-primary text-primary-ink" : "bg-muted text-muted-ink"}`}>
            {j + 1}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Result({ r, st, pathwayId }: { r: ExamResult; st: ExamStatus; pathwayId: string }) {
  const [name, setName] = useState(st.name);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pct = Math.round((r.correct / r.total) * 100);

  if (!r.passed) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6" data-testid="exam-result">
        <p className="font-display text-2xl font-semibold">{r.correct} de {r.total} ({pct} %)</p>
        <p className="mt-2 text-muted-ink">Necesitas {st.passPercent} % para aprobar. {st.nextAttemptAt ? `Puedes reintentar desde el ${whenText(st.nextAttemptAt)}.` : ""}</p>
        {r.review.length > 0 && (
          <>
            <p className="mt-5 font-medium">Repasa la lección escrita de:</p>
            <ul className="mt-2 flex flex-wrap gap-2 text-sm">
              {r.review.map((id) => (
                <li key={id}><Link to={`/lecciones/${id}#leccion-escrita`} className="inline-block rounded-full border border-line px-3 py-1 hover:border-primary">{getLesson(id)?.title ?? id}</Link></li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }
  if (st.certificate) {
    return (
      <div className="rounded-2xl border border-primary bg-card p-6" data-testid="exam-result">
        <p className="font-display text-2xl font-semibold">¡Aprobaste!</p>
        <p className="mt-2">Tu certificado está emitido a nombre de <b>{st.certificate.name}</b>.</p>
        <a href={certificateUrl(st.certificate.code)} className={`mt-5 inline-block ${primary}`}>Ver mi certificado</a>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-primary bg-card p-6" data-testid="exam-result">
      <p className="font-display text-2xl font-semibold">¡Aprobaste! {r.correct} de {r.total} ({pct} %)</p>
      <p className="mt-2 text-muted-ink">Confirma cómo quieres que aparezca tu nombre. Después de emitirlo no se puede cambiar.</p>
      <form
        className="mt-5 flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setSending(true);
          setError(null);
          try {
            const { certificate } = await issueCertificate(pathwayId, name);
            window.location.assign(certificateUrl(certificate.code));
          } catch (err) {
            setError((err as Error).message);
            setSending(false);
          }
        }}
      >
        <label className="grid flex-1 gap-1 text-sm">
          Nombre en el certificado
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required minLength={2}
            className="rounded-xl border border-line bg-bg px-4 py-2.5 text-base text-ink focus:border-primary focus:outline-none" />
        </label>
        <button type="submit" className={primary} disabled={sending}>{sending ? "Emitiendo…" : "Emitir mi certificado"}</button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-alert">{error}</p>}
    </div>
  );
}
