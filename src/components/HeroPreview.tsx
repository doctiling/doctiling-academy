import { lessonsOf, pathways } from "../content";

/** Decorative preview of the first pathway for the hero: three nodes and the badge. */
export function HeroPreview() {
  const p = pathways[0];
  const ls = lessonsOf(p).slice(0, 4);
  const xs = [18, 62, 30, 70];
  return (
    <div className="relative hidden rounded-3xl border border-line bg-card/70 p-6 shadow-2xl backdrop-blur md:block" aria-hidden="true">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Ruta · {p.title}</p>
      <div className="relative mt-4 h-72">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 288" preserveAspectRatio="none">
          <path d="M 18 36 C 18 72, 62 72, 62 108 C 62 144, 30 144, 30 180 C 30 216, 70 216, 70 252" fill="none" stroke="var(--color-line)" strokeWidth="5" strokeDasharray="2 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M 18 36 C 18 72, 62 72, 62 108" fill="none" stroke="var(--color-primary)" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {ls.map((l, i) => {
          const state = i < 2 ? "done" : i === 2 ? "next" : "todo";
          return (
            <div key={l.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-3" style={{ left: `${xs[i]}%`, top: 36 + i * 72, ["--accent" as string]: "var(--color-primary)" }}>
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full border-4 font-display font-semibold ${state === "next" ? "node-next" : ""}`}
                style={{
                  borderColor: state === "todo" ? "var(--color-line)" : "var(--color-primary)",
                  background: state === "done" ? "var(--color-primary)" : "var(--color-card)",
                  color: state === "done" ? "var(--color-bg)" : "var(--color-ink)",
                }}
              >
                {state === "done" ? "✓" : i + 1}
              </span>
              <span className="w-40 rounded-lg border border-line bg-bg/80 px-2.5 py-1.5 text-xs leading-snug">{l.title}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between rounded-2xl bg-pill px-4 py-3 text-sm">
        <span className="text-muted-ink">Progreso</span>
        <span className="font-semibold text-primary">2 de {lessonsOf(p).length} · sigue «{ls[2].title}»</span>
      </div>
      
    </div>
  );
}
