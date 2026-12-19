import { Link } from "react-router";
import { ACCENT_COLOR, getLesson, type Pathway } from "../content";
import { pathwayProgress, useProgress } from "../progress";
import { Badge } from "./Badge";

const ROW = 120;

type Row =
  | { kind: "module"; title: string; index: number; x: number }
  | { kind: "lesson"; id: string; x: number; order: number };

/** Winding map: modules are stations, lessons are nodes joined by one path (US2). */
export function PathwayMap({ pathway }: { pathway: Pathway }) {
  const { done } = useProgress();
  const ids = pathway.modules.flatMap((m) => m.lessons);
  const { nextId, earned } = pathwayProgress(ids, done);
  const color = ACCENT_COLOR[pathway.accent];

  const rows: Row[] = [];
  let order = 0;
  pathway.modules.forEach((m, mi) => {
    rows.push({ kind: "module", title: m.title, index: mi + 1, x: 50 });
    m.lessons.forEach((id) => {
      rows.push({ kind: "lesson", id, x: 50 + 30 * Math.sin(order * 1.15 + 0.9), order: order + 1 });
      order++;
    });
  });
  const height = rows.length * ROW + ROW / 2;
  const pts = rows.map((r, i) => [r.x, i * ROW + ROW / 2] as const);
  const d = pts.map(([x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = pts[i - 1];
    const my = (py + y) / 2;
    return `C ${px} ${my}, ${x} ${my}, ${x} ${y}`;
  }).join(" ");
  // How far the "done" stroke reaches: up to the last completed node in reading order.
  const lastDoneRow = rows.reduce((acc, r, i) => (r.kind === "lesson" && done.has(r.id) ? i : acc), -1);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="relative" style={{ height }}>
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={d} fill="none" stroke="var(--color-line)" strokeWidth="6" vectorEffect="non-scaling-stroke" strokeDasharray="2 10" strokeLinecap="round" />
          {lastDoneRow > 0 && (
            <path
              d={pts.slice(0, lastDoneRow + 1).map(([x, y], i, a) => {
                if (i === 0) return `M ${x} ${y}`;
                const [px, py] = a[i - 1];
                const my = (py + y) / 2;
                return `C ${px} ${my}, ${x} ${my}, ${x} ${y}`;
              }).join(" ")}
              fill="none" stroke={color} strokeWidth="6" vectorEffect="non-scaling-stroke" strokeLinecap="round"
            />
          )}
        </svg>
        <ol className="relative h-full list-none" aria-label={`Mapa de la ruta ${pathway.title}`}>
          {rows.map((r, i) => {
            const top = i * ROW + ROW / 2;
            if (r.kind === "module") {
              return (
                <li key={`m${r.index}`} className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top }}>
                  <span className="block w-max max-w-[86vw] rounded-full border border-line bg-card px-4 py-1.5 text-center text-xs font-medium uppercase tracking-wider text-muted-ink">
                    Módulo {r.index} · {r.title}
                  </span>
                </li>
              );
            }
            const l = getLesson(r.id)!;
            const isDone = done.has(r.id);
            const isNext = r.id === nextId;
            const state = isDone ? "hecha" : isNext ? "siguiente" : "pendiente";
            const right = r.x > 50;
            return (
              <li
                key={r.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ top, left: `${r.x}%`, ["--accent" as string]: color }}
                data-testid="map-node"
                data-state={state}
              >
                <Link to={`/lecciones/${r.id}`} className="group relative flex items-center" aria-label={`${r.order}. ${l.title} (${state})`}>
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 font-display text-lg font-semibold transition-transform group-hover:scale-110 ${isNext ? "node-next" : ""}`}
                    style={{
                      borderColor: isDone || isNext ? color : "var(--color-line)",
                      background: isDone ? color : "var(--color-card)",
                      color: isDone ? "var(--color-bg)" : "var(--color-ink)",
                    }}
                  >
                    {isDone ? "✓" : r.order}
                  </span>
                  <span
                    className={`absolute top-1/2 w-40 -translate-y-1/2 rounded-xl border border-line bg-card/90 px-3 py-2 text-sm leading-snug shadow-lg transition group-hover:border-primary/60 sm:w-60 ${right ? "right-full mr-4 text-right" : "left-full ml-4"}`}
                  >
                    <span className="block font-medium text-ink group-hover:underline">{l.title}</span>
                    <span className="block text-xs text-muted-ink">
                      {isNext ? "Siguiente · " : ""}{l.minutes} min
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-4 flex justify-center">
        <Badge pathway={pathway} earned={earned} />
      </div>
    </div>
  );
}
