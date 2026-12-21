import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { DemoSteps, LessonArticle } from "../components/LessonArticle";
import { LessonPlayer, type PlayRequest, type Which } from "../components/LessonPlayer";
import { useLessonExtra } from "../lessonExtra";
import { QuizCard } from "../components/QuizCard";
import { ACCENT_COLOR, getLesson, moduleOf, neighbors, pathwayOf, productLink } from "../content";
import { useProgress } from "../progress";
import { NotFound } from "./NotFound";

export function LessonPage() {
  const { id = "" } = useParams();
  const l = getLesson(id);
  const { isDone, isLocked, toggle } = useProgress();
  const extra = useLessonExtra(id);
  const [req, setReq] = useState<PlayRequest>({ which: "tutorial", t: 0, play: false, seq: 0 });
  const [reqFor, setReqFor] = useState(id);
  const player = useRef<HTMLDivElement>(null);
  if (reqFor !== id) { setReqFor(id); setReq({ which: "tutorial", t: 0, play: false, seq: 0 }); }
  if (!l) return <NotFound />;
  const request = (which: Which, t: number, play = true) => setReq((r) => ({ which, t, play, seq: r.seq + 1 }));
  const seek = (which: Which) => (t: number) => {
    request(which, t);
    player.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };
  const p = pathwayOf(l.id)!;
  const m = moduleOf(p, l.id)!;
  const { prev, next } = neighbors(l.id);
  const done = isDone(l.id);
  const color = ACCENT_COLOR[p.accent];
  const requires = l.requires.map(getLesson).filter((x) => x !== undefined);

  return (
    <article className="mx-auto max-w-6xl px-5 pb-20 pt-10" key={l.id}>
      <header className="max-w-3xl">
      <nav aria-label="Migas" className="text-sm text-muted-ink">
        <Link to="/" className="hover:text-ink">Academia</Link> / <Link to={`/rutas/${p.id}`} className="hover:text-ink">{p.title}</Link> / {m.title}
      </nav>
      <h1 className="mt-4 font-display text-3xl font-semibold leading-tight md:text-4xl">{l.title}</h1>
      <p className="mt-3 text-lg text-muted-ink">{l.summary}</p>
      <p className="mt-2 text-sm text-muted-ink">{l.minutes} min{requires.length > 0 && <> · Antes conviene: {requires.map((r, i) => (
        <span key={r.id}>{i > 0 && ", "}<Link className="underline hover:text-ink" to={`/lecciones/${r.id}`}>{r.title}</Link></span>
      ))}</>}</p>
      </header>

      <div className="mt-8 scroll-mt-20" ref={player}>
        <LessonPlayer key={l.id} title={l.title} videoId={l.videoId} demoVideoId={l.demoVideoId} minutes={l.minutes} extra={extra} req={req} onRequest={request} />
      </div>

      <div className="mx-auto max-w-3xl">

      <section className="mt-10" aria-labelledby="conceptos">
        <h2 id="conceptos" className="font-display text-2xl font-semibold">Conceptos clave</h2>
        <dl className="mt-4 grid gap-4">
          {l.concepts.map((c) => (
            <div key={c.term} className="rounded-xl border border-line p-5">
              <dt className="font-semibold">{c.term}</dt>
              <dd className="mt-1 text-muted-ink">{c.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {extra && <LessonArticle extra={extra} onSeek={seek("tutorial")} />}
      {extra && l.demoVideoId && <DemoSteps extra={extra} onSeek={seek("demo")} />}

      <section className="glow-bg mt-12 rounded-2xl border p-6" style={{ borderColor: color }} aria-labelledby="asi">
        <h2 id="asi" className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider" style={{ color }}>Así lo hace Doctiling</h2>
        <p className="mt-3 text-lg leading-relaxed">{l.doctiling.text}</p>
        <a href={productLink(l.id, "lesson", l.doctiling.path)} className="mt-4 inline-block text-sm font-medium underline" style={{ color }}>
          Pruébalo en Doctiling →
        </a>
      </section>

      {l.quiz && <div className="mt-10"><QuizCard quiz={l.quiz} key={l.id} /></div>}

      {l.resources.length > 0 && (
        <section className="mt-10" aria-labelledby="recursos">
          <h2 id="recursos" className="font-display text-2xl font-semibold">Para profundizar</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-ink">
            {l.resources.map((r) => <li key={r.url}><a className="underline hover:text-ink" href={r.url} target="_blank" rel="noopener">{r.title}</a></li>)}
          </ul>
        </section>
      )}

      <div className="mt-12 flex flex-col gap-6 border-t border-line pt-8">
        <button
          type="button"
          onClick={() => toggle(l.id)}
          aria-pressed={done}
          className="self-start rounded-full px-6 py-3 font-medium transition"
          style={done ? { background: "transparent", color, border: `1px solid ${color}` } : { background: color, color: "var(--color-bg)" }}
        >
          {done ? "✓ Completada · desmarcar" : "Marcar como completada"}
        </button>
        {isLocked(l.id) && (
          <p className="-mt-3 text-sm text-muted-ink" data-testid="wall-hint">
            Ya hiciste las lecciones gratis de esta ruta sin cuenta: inicia sesión para seguir marcando tu avance.
          </p>
        )}
        <nav aria-label="Lecciones" className="grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link to={`/lecciones/${prev.id}`} className="rounded-xl border border-line p-4 hover:border-primary">
              <span className="text-xs text-muted-ink">← Anterior</span><span className="mt-1 block font-medium">{prev.title}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link to={`/lecciones/${next.id}`} className="rounded-xl border border-line p-4 text-right hover:border-primary">
              <span className="text-xs text-muted-ink">Siguiente →</span><span className="mt-1 block font-medium">{next.title}</span>
            </Link>
          ) : (
            <Link to={`/rutas/${p.id}`} className="rounded-xl border border-line p-4 text-right hover:border-primary">
              <span className="text-xs text-muted-ink">Fin de la ruta</span><span className="mt-1 block font-medium">Ver tu insignia →</span>
            </Link>
          )}
        </nav>
      </div>
      </div>
    </article>
  );
}
