import { Link } from "react-router";
import { ACCENT_COLOR, LEVEL_LABEL, formatMinutes, lessonsOf, minutesOf, type Pathway } from "../content";
import { pathwayProgress, useProgress } from "../progress";
import { ProgressRing } from "./ProgressRing";

export function PathwayCard({ pathway }: { pathway: Pathway }) {
  const { done } = useProgress();
  const lessons = lessonsOf(pathway);
  const prog = pathwayProgress(lessons.map((l) => l.id), done);
  const color = ACCENT_COLOR[pathway.accent];
  const started = prog.completed > 0;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card p-6 transition hover:-translate-y-0.5 hover:border-primary/60" data-testid="pathway-card">
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium" style={{ color }}>{LEVEL_LABEL[pathway.level]}</span>
          <h3 className="mt-3 font-display text-2xl font-semibold leading-tight">
            <Link to={`/rutas/${pathway.id}`} className="after:absolute after:inset-0">{pathway.title}</Link>
          </h3>
        </div>
        <ProgressRing percent={prog.percent} color={color} label={`${prog.percent}% completado`} />
      </div>
      <p className="mt-3 text-sm text-muted-ink">{pathway.tagline}</p>
      <div className="mt-5 flex items-center gap-1.5" aria-hidden="true">
        {lessons.map((l) => (
          <span key={l.id} className="h-1.5 flex-1 rounded-full" style={{ background: done.has(l.id) ? color : "var(--color-line)" }} />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted-ink">{lessons.length} lecciones · {formatMinutes(minutesOf(pathway))}</span>
        {started && prog.nextId ? (
          <Link to={`/lecciones/${prog.nextId}`} className="relative z-10 font-medium" style={{ color }}>Continuar →</Link>
        ) : prog.earned ? (
          <span className="font-medium" style={{ color }}>Insignia ganada ✓</span>
        ) : (
          <span className="font-medium" style={{ color }}>Empezar →</span>
        )}
      </div>
    </article>
  );
}
