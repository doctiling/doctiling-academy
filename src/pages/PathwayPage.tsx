import { Link, useParams } from "react-router";
import { ExamBlock } from "../components/ExamBlock";
import { PathwayMap } from "../components/PathwayMap";
import { ProgressRing } from "../components/ProgressRing";
import { ACCENT_COLOR, LEVEL_LABEL, formatMinutes, getPathway, lessonsOf, minutesOf } from "../content";
import { pathwayProgress, useProgress } from "../progress";
import { NotFound } from "./NotFound";

export function PathwayPage() {
  const { id = "" } = useParams();
  const p = getPathway(id);
  const { done } = useProgress();
  if (!p) return <NotFound />;
  const lessons = lessonsOf(p);
  const prog = pathwayProgress(lessons.map((l) => l.id), done);
  const color = ACCENT_COLOR[p.accent];
  const cta = prog.nextId ?? lessons[0].id;
  return (
    <>
      <section className="glow-bg">
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-14">
          <nav aria-label="Migas" className="text-sm text-muted-ink"><Link to="/" className="hover:text-ink">Academia</Link> / Rutas</nav>
          <div className="mt-6 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium" style={{ color }}>{LEVEL_LABEL[p.level]}</span>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-tight md:text-5xl">{p.title}</h1>
              <p className="mt-4 text-lg text-muted-ink">{p.tagline}</p>
              <p className="mt-3 text-sm text-muted-ink">{p.modules.length} módulos · {lessons.length} lecciones · {formatMinutes(minutesOf(p))}</p>
            </div>
            <div className="flex items-center gap-4">
              <ProgressRing percent={prog.percent} color={color} size={72} label={`${prog.percent}% completado`} />
              <Link to={`/lecciones/${cta}`} className="rounded-full px-6 py-3 font-medium text-primary-ink transition hover:brightness-110" style={{ background: color }}>
                {prog.completed === 0 ? "Empezar la ruta" : prog.earned ? "Repasar" : "Continuar"}
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-12" aria-label="Mapa de la ruta">
        <PathwayMap pathway={p} />
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-16" id="examen">
        <ExamBlock pathway={p} />
      </section>
    </>
  );
}
