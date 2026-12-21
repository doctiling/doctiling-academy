import { clock, type Block, type LessonExtra } from "../lessonExtra";

export const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The lesson in writing: what the tutorial shows on screen — definitions, lists, comparisons, tables, the code
 *  and its real output — section by section, each with a link to that moment of the video. */
export function LessonArticle({ extra, onSeek }: { extra: LessonExtra; onSeek: (t: number) => void }) {
  return (
    <section className="mt-12" aria-labelledby="leccion-escrita">
      <h2 id="leccion-escrita" className="font-display text-2xl font-semibold">La lección, por escrito</h2>
      <p className="mt-2 text-sm text-muted-ink">Todo lo que explica el tutorial, para leerlo a tu ritmo, copiar el código y volver al momento exacto del video.</p>
      {extra.intro.map((p, i) => <p key={i} className="mt-4 text-lg leading-relaxed">{p}</p>)}
      <nav aria-label="En esta lección" className="mt-5 rounded-xl border border-line p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">En esta lección</p>
        <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          {extra.article.map((s, i) => (
            <li key={s.title}><a className="hover:text-ink text-muted-ink" href={`#${slug(s.title)}`}>{i + 1}. {s.title}</a></li>
          ))}
        </ol>
      </nav>
      {extra.article.map((s) => (
        <div key={s.title} className="mt-10 scroll-mt-36" id={slug(s.title)}>
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-xl font-semibold">{s.title}</h3>
            <SeekLink t={s.t} onSeek={onSeek} />
          </div>
          {s.intro && <p className="mt-2 text-lg leading-relaxed text-muted-ink">{s.intro}</p>}
          {s.text.map((p, i) => <p key={i} className="mt-4 leading-relaxed">{p}</p>)}
          <div className="mt-4 grid gap-4">
            {s.blocks.map((b, i) => <BlockView key={i} b={b} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

/** The live demo (the annex), step by step, each step linked to its moment. */
export function DemoSteps({ extra, onSeek }: { extra: LessonExtra; onSeek: (t: number) => void }) {
  if (!extra.demoSteps.length) return null;
  return (
    <section className="mt-12" aria-labelledby="demo-pasos">
      <h2 id="demo-pasos" className="font-display text-2xl font-semibold">Demo en vivo en Doctiling, paso a paso</h2>
      <p className="mt-2 text-muted-ink">El anexo del video: lo mismo, hecho en el producto sobre una base con datos ficticios (Nortera Logística).</p>
      <ol className="mt-5 grid gap-3">
        {extra.demoSteps.map((s, i) => (
          <li key={`${s.t}-${i}`} className="flex gap-4 rounded-xl border border-line p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pill text-sm font-medium text-primary">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold">{s.title}</p>
                <SeekLink t={s.t} onSeek={onSeek} />
              </div>
              <p className="mt-1 text-muted-ink">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function SeekLink({ t, onSeek }: { t: number; onSeek: (t: number) => void }) {
  return (
    <button type="button" onClick={() => onSeek(t)} className="shrink-0 text-sm tabular-nums text-primary hover:underline" aria-label={`Ver en el video desde ${clock(t)}`}>
      ▶ {clock(t)}
    </button>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case "definition":
      return (
        <div className="rounded-xl border border-line p-5">
          {b.kicker && <p className="text-xs font-medium uppercase tracking-wider text-primary">{b.kicker}</p>}
          <p className="mt-1 font-semibold">{b.term}</p>
          <p className="mt-1 text-muted-ink">{b.text}</p>
          {b.example && <p className="mt-3 border-l-2 border-primary pl-3 text-sm text-muted-ink"><span className="font-medium text-ink">Ejemplo: </span>{b.example}</p>}
        </div>
      );
    case "points":
      return (
        <div className="rounded-xl border border-line p-5">
          {b.title && <p className="font-semibold">{b.title}</p>}
          <ul className="mt-2 grid gap-2">
            {b.items.map((it, i) => (
              <li key={i} className="flex gap-2 text-muted-ink"><span className="text-primary">•</span><span>{it.k && <strong className="font-medium text-ink">{it.k}: </strong>}{it.v}</span></li>
            ))}
          </ul>
          {b.note && <p className="mt-3 text-sm text-muted-ink">{b.note}</p>}
        </div>
      );
    case "compare":
      return (
        <div className="rounded-xl border border-line p-5">
          {b.title && <p className="font-semibold">{b.title}</p>}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([["left", b.left], ["right", b.right]] as const).map(([side, c]) => (
              <div key={side} className={`rounded-lg border p-4 ${b.win === side ? "border-primary" : "border-line"}`}>
                <p className="text-sm font-medium">{c.title}</p>
                <ul className="mt-2 grid gap-1 text-sm text-muted-ink">{c.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
          {b.verdict && <p className="mt-3 text-sm"><span className="text-primary">→ </span>{b.verdict}</p>}
        </div>
      );
    case "table":
      return (
        <figure className="overflow-x-auto rounded-xl border border-line">
          {b.title && <figcaption className="border-b border-line px-4 py-3 font-semibold">{b.title}</figcaption>}
          <table className="w-full text-left text-sm">
            <thead className="bg-card text-muted-ink"><tr>{b.cols.map((c) => <th key={c} className="px-4 py-2 font-medium">{c}</th>)}</tr></thead>
            <tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="px-4 py-2">{c}</td>)}</tr>)}</tbody>
          </table>
          {b.caption && <p className="border-t border-line px-4 py-2 text-xs text-muted-ink">{b.caption}</p>}
        </figure>
      );
    case "code":
      return (
        <figure className="overflow-hidden rounded-xl border border-line">
          <figcaption className="flex justify-between border-b border-line bg-card px-4 py-2 text-sm">
            <span className="font-medium">{b.title}</span><span className="text-muted-ink">{b.file || b.lang}</span>
          </figcaption>
          <pre className="overflow-x-auto bg-secondary p-4 text-sm leading-relaxed"><code>{b.code}</code></pre>
          {b.caption && <p className="border-t border-line px-4 py-2 text-xs text-muted-ink">{b.caption}</p>}
        </figure>
      );
    case "terminal":
      return (
        <figure className="overflow-hidden rounded-xl border border-line">
          <figcaption className="border-b border-line bg-card px-4 py-2 text-sm font-medium">{b.title || "Terminal"}</figcaption>
          <pre className="overflow-x-auto bg-secondary p-4 text-sm leading-relaxed">
            {b.lines.map((l, i) => <span key={i} className={`block ${l.startsWith("$") || l.startsWith(">>>") ? "text-primary" : ""}`}>{l || " "}</span>)}
          </pre>
          {b.caption && <p className="border-t border-line px-4 py-2 text-xs text-muted-ink">{b.caption}</p>}
        </figure>
      );
    case "diagram":
      return (
        <figure className="rounded-xl border border-line p-5">
          {b.title && <figcaption className="font-semibold">{b.title}</figcaption>}
          <ul className="mt-3 flex flex-wrap gap-2">
            {b.nodes.map((n, i) => (
              <li key={i} className="rounded-lg border border-line bg-card px-3 py-2 text-sm">
                <span className="font-medium">{n.label}</span>{n.sub && <span className="block text-xs text-muted-ink">{n.sub}</span>}
              </li>
            ))}
          </ul>
          {b.links.length > 0 && (
            <ol className="mt-3 grid gap-1 text-sm text-muted-ink">
              {b.links.map((l, i) => <li key={i}>{l.from} <span className="text-primary">→</span> {l.to}{l.label && <> · <span className="text-ink">{l.label}</span></>}</li>)}
            </ol>
          )}
          {b.caption && <p className="mt-3 text-sm text-muted-ink">{b.caption}</p>}
        </figure>
      );
    case "recap":
      return (
        <ul className="grid gap-2 rounded-xl border border-primary p-5">
          {b.items.map((x, i) => <li key={i} className="flex gap-2"><span className="text-primary">✓</span><span>{x}</span></li>)}
        </ul>
      );
  }
}
