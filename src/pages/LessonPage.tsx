import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router";
import { DemoSteps, LessonArticle, slug } from "../components/LessonArticle";
import { LessonSidebar, PlayerStage, usePlayer, type PlayRequest, type Which } from "../components/LessonPlayer";
import { QuizCard } from "../components/QuizCard";
import { ShareMenu } from "../components/ShareMenu";
import { ACCENT_COLOR, getLesson, lessonsOf, moduleOf, neighbors, pathwayOf, productLink, site } from "../content";
import { readingMinutes, useLessonExtra } from "../lessonExtra";
import { track } from "../analytics";
import { useProgress } from "../progress";
import { NotFound } from "./NotFound";

type Tab = "general" | "escrita" | "demo" | "recursos";
const START: PlayRequest = { which: "tutorial", t: 0, play: false, seq: 0 };

/** Learning layout: the video on a dark band and, beside it, the pathway, chapters and transcript; below, the
 *  lesson in tabs (overview, written lesson, live demo step by step, resources). Every tab is in the pre-rendered
 *  HTML (inactive ones `hidden`), so the written lesson is indexable. */
export function LessonPage() {
  const { id = "" } = useParams();
  const l = getLesson(id);
  const { isDone, isLocked, toggle, markDone } = useProgress();
  const extra = useLessonExtra(id);
  const [req, setReq] = useState<PlayRequest>(START);
  // null = the default: the written lesson when it exists (it is the lesson's main text), else the overview.
  const [chosen, setTab] = useState<Tab | null>(null);
  const [shownFor, setShownFor] = useState(id);
  if (shownFor !== id) { setShownFor(id); setReq(START); setTab(null); }
  const player = usePlayer(l?.videoId ?? null, l?.demoVideoId, req);
  const top = useRef<HTMLDivElement>(null);
  const tabsAt = useRef<HTMLDivElement>(null);
  const { hash } = useLocation();
  const [justDone, setJustDone] = useState(false);
  const autoFor = useRef<string | null>(null);

  // The lesson counts as done when its tutorial ends (or 90 % of it has played) — no button needed.
  const watched = player.which === "tutorial" && player.playing &&
    (player.ended || (player.duration > 0 && player.time / player.duration >= 0.9));
  // Marking needs the tutorial seen to the end (90 %); lessons without a video can be marked by hand.
  const [seenId, setSeenId] = useState<string | null>(null);
  useEffect(() => { if (watched && l) setSeenId(l.id); }, [watched, l]);
  const canMark = !!l && (!l.videoId || seenId === l.id);
  useEffect(() => {
    if (!watched || !l || autoFor.current === l.id) return;
    autoFor.current = l.id;
    track(l.id, "tutorial_visto");
    if (isDone(l.id)) return;
    markDone(l.id);
    setJustDone(true);
  }, [watched, l, isDone, markDone]);
  useEffect(() => { setJustDone(false); }, [id]);
  useEffect(() => {
    if (!justDone) return;
    const t = setTimeout(() => setJustDone(false), 5000);
    return () => clearTimeout(t);
  }, [justDone]);

  useEffect(() => { track(id, "vista"); }, [id]);

  // How far the written lesson is read: its middle section and its end («Practica»), once per lesson.
  useEffect(() => {
    if (!extra || typeof IntersectionObserver === "undefined") return;
    const marks: [string, "escrita_mitad" | "escrita_final"][] = [
      [slug(extra.article[Math.floor(extra.article.length / 2)]?.title ?? ""), "escrita_mitad"],
      ["practica", "escrita_final"],
    ];
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const ev = marks.find(([mid]) => mid === e.target.id)?.[1];
        if (ev && e.isIntersecting && e.target.closest("[data-tab]:not([hidden])")) { track(id, ev); io.unobserve(e.target); }
      }
    });
    for (const [mid] of marks) { const el = document.getElementById(mid); if (el) io.observe(el); }
    return () => io.disconnect();
  }, [extra, id]);

  // A link to a section of the written lesson (#medir-la-cercania) opens that tab and lands there.
  useEffect(() => {
    if (!hash || !extra) return;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return;
    const panel = el.closest<HTMLElement>("[data-tab]")?.dataset.tab as Tab | undefined;
    if (panel) setTab(panel);
    requestAnimationFrame(() => el.scrollIntoView?.());
  }, [hash, extra]);

  if (!l) return <NotFound />;
  const p = pathwayOf(l.id)!;
  const m = moduleOf(p, l.id)!;
  const { prev, next } = neighbors(l.id);
  const done = isDone(l.id);
  const color = ACCENT_COLOR[p.accent];
  const requires = l.requires.map(getLesson).filter((x) => x !== undefined);
  const all = lessonsOf(p);
  const order = all.findIndex((x) => x.id === l.id) + 1;
  const doneInPath = all.filter((x) => isDone(x.id)).length;
  const shareUrl = `${site.url.replace(/\/$/, "")}/lecciones/${l.id}`;
  const request = (which: Which, t: number) => setReq((r) => ({ which, t, play: true, seq: r.seq + 1 }));
  const seek = (which: Which) => (t: number) => {
    request(which, t);
    top.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };
  // Switching tabs while reading further down starts the new tab at its top, under the sticky bars.
  const openTab = (k: Tab) => {
    if (k !== tab && k !== "escrita") track(l.id, `pestana_${k === "general" ? "resumen" : k}` as "pestana_resumen");
    setTab(k);
    const el = tabsAt.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView?.({ block: "start" });
  };
  const tab: Tab = chosen ?? (extra ? "escrita" : "general");
  const readMin = extra ? readingMinutes(extra) : 0;
  const read = () => { track(l.id, "boton_leer"); openTab("escrita"); tabsAt.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }); };
  const tabs: [Tab, string][] = [
    ...(extra ? ([["escrita", `📖 Lección escrita · ${readMin} min`]] as [Tab, string][]) : []),
    ["general", "Resumen y repaso"],
    ...(extra && l.demoVideoId ? ([["demo", "Demo paso a paso"]] as [Tab, string][]) : []),
    ...(l.resources.length ? ([["recursos", "Recursos"]] as [Tab, string][]) : []),
  ];

  const doctilingCard = (where: string) => (
    <section className="glow-bg rounded-2xl border p-5" style={{ borderColor: color }} aria-labelledby={`asi-${where}`}>
                  <h2 id={`asi-${where}`} className="text-xs font-medium uppercase tracking-wider" style={{ color }}>Así lo hace Doctiling</h2>
                  <p className="mt-3 leading-relaxed">{l.doctiling.text}</p>
                  <a href={productLink(l.id, "lesson", l.doctiling.path)} className="mt-4 inline-block text-sm font-medium underline" style={{ color }}>
                    Pruébalo en Doctiling →
                  </a>
                </section>
  );
  const quiz = l.quiz && <div className="mt-10"><QuizCard quiz={l.quiz} key={l.id} /></div>;

  return (
    <article key={l.id} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div ref={top} className="flex scroll-mt-16 items-center gap-4 border-b border-line bg-bg px-5 py-3">
          <div className="min-w-0 flex-1">
            <nav aria-label="Migas" className="truncate text-xs text-muted-ink">
              <Link to="/" className="hover:text-ink">Academia</Link> / <Link to={`/rutas/${p.id}`} className="hover:text-ink">{p.title}</Link> / {m.title}
            </nav>
            <h1 className="mt-1 truncate font-display text-xl font-semibold leading-tight md:text-2xl">{l.title}</h1>
          </div>
          {extra && (
            <button type="button" onClick={read} className="hidden shrink-0 rounded-full border border-line px-3 py-1.5 text-sm transition hover:border-primary lg:block">
              📖 Leer la lección · {readMin} min
            </button>
          )}
          <div className="hidden shrink-0 text-right text-xs text-muted-ink md:block" aria-label="Tu progreso en la ruta">
            <span>Lección {order} de {all.length} · {doneInPath} completadas</span>
            <span className="mt-1 block h-1.5 w-40 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round((doneInPath / all.length) * 100)}%` }} />
            </span>
          </div>
          {done || canMark ? (
            <button
              type="button"
              onClick={() => toggle(l.id)}
              aria-pressed={done}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${done ? "border border-primary text-primary" : "bg-primary text-primary-ink hover:brightness-110"}`}
            >
              {done ? "✓ Completada" : "Marcar como completada"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => request("tutorial", 0)}
              className="shrink-0 rounded-full border border-line px-3 py-1.5 text-sm text-muted-ink transition hover:border-primary hover:text-ink"
              title="La lección se marca sola al terminar el tutorial"
            >
              ▶ Mira el tutorial para completarla
            </button>
          )}
          <ShareMenu url={shareUrl} title={l.title} text={l.summary} compact />
        </div>

        <div className="min-w-0"><PlayerStage player={player} title={l.title} req={req} onRequest={request} onRead={extra ? read : undefined} /></div>

        <aside className="h-[28rem] border-b border-line lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:h-auto lg:border-b-0 lg:border-l" aria-label="Contenido de la ruta">
          <div className="h-full lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]">
            <LessonSidebar pathway={p} lesson={l} extra={extra} player={player} isDone={isDone} onToggle={toggle} onRequest={request} onRead={extra ? read : undefined} readMinutes={readMin} />
          </div>
        </aside>

        <div className="min-w-0">
        <div ref={tabsAt} className="scroll-mt-16" aria-hidden="true" />
        <div role="tablist" aria-label="Lección" className="sticky top-16 z-30 flex gap-1 overflow-x-auto border-b border-line bg-bg/95 px-5 backdrop-blur">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              id={`tab-${k}`}
              role="tab"
              type="button"
              aria-selected={tab === k}
              aria-controls={`panel-${k}`}
              onClick={() => openTab(k)}
              className={`whitespace-nowrap px-3 py-4 text-sm ${tab === k ? "border-b-2 border-primary font-medium text-ink" : "text-muted-ink hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mx-auto max-w-4xl px-5 pb-20 pt-8">
          <Panel k="general" tab={tab}>
            <p className="text-xl leading-relaxed">{l.summary}</p>
            <p className="mt-3 text-sm text-muted-ink">
              {l.minutes} min de tutorial{l.demoVideoId && " + demo en vivo"}{requires.length > 0 && <> · Antes conviene: {requires.map((r, i) => (
                <span key={r.id}>{i > 0 && ", "}<Link className="underline hover:text-ink" to={`/lecciones/${r.id}`}>{r.title}</Link></span>
              ))}</>}
            </p>

            <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_18rem]">
              <section aria-labelledby="conceptos">
                <h2 id="conceptos" className="font-display text-2xl font-semibold">Conceptos clave</h2>
                <dl className="mt-4 grid gap-3">
                  {l.concepts.map((c) => (
                    <div key={c.term} className="rounded-xl border border-line p-5">
                      <dt className="font-semibold">{c.term}</dt>
                      <dd className="mt-1 text-muted-ink">{c.text}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <div className="flex flex-col gap-4">
                {doctilingCard("resumen")}
                {extra && (
                  <div className="rounded-2xl border border-line p-5 text-sm">
                    <p className="font-medium">Sigue aprendiendo</p>
                    <button type="button" className="mt-2 block text-left text-primary hover:underline" onClick={() => openTab("escrita")}>Leer la lección completa →</button>
                    {l.demoVideoId && <button type="button" className="mt-1 block text-left text-primary hover:underline" onClick={() => request("demo", 0)}>Ver la demo en vivo →</button>}
                  </div>
                )}
              </div>
            </div>

            {quiz}
          </Panel>

          {extra && (
            <Panel k="escrita" tab={tab}>
              <LessonArticle extra={extra} onSeek={seek("tutorial")} peek={{ videoId: l.videoId, lesson: l.id }} />
              {/* After reading: the product, then check yourself. */}
              <div className="mt-12 max-w-xl">{doctilingCard("escrita")}</div>
              {quiz}
            </Panel>
          )}
          {extra && l.demoVideoId && (
            <Panel k="demo" tab={tab}>
              <DemoSteps extra={extra} onSeek={seek("demo")} peek={{ videoId: l.demoVideoId, lesson: l.id }} />
            </Panel>
          )}
          {l.resources.length > 0 && (
            <Panel k="recursos" tab={tab}>
              <section aria-labelledby="recursos">
                <h2 id="recursos" className="font-display text-2xl font-semibold">Para profundizar</h2>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-ink">
                  {l.resources.map((r) => <li key={r.url}><a className="underline hover:text-ink" href={r.url} target="_blank" rel="noopener">{r.title}</a></li>)}
                </ul>
              </section>
            </Panel>
          )}

          <div className="mt-12 flex flex-col gap-6 border-t border-line pt-8">
            {done || canMark ? (
              <button
                type="button"
                onClick={() => toggle(l.id)}
                aria-pressed={done}
                className="self-start rounded-full px-6 py-3 font-medium transition"
                style={done ? { background: "transparent", color, border: `1px solid ${color}` } : { background: color, color: "var(--color-bg)" }}
              >
                {done ? "✓ Completada · desmarcar" : "Marcar como completada"}
              </button>
            ) : (
              <p className="text-sm text-muted-ink" data-testid="watch-hint">
                La lección se marca como completada cuando terminas el tutorial.{" "}
                <button type="button" onClick={() => request("tutorial", 0)} className="text-primary underline underline-offset-4">Ver el tutorial</button>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-4 text-sm">
              <span className="text-muted-ink">¿Te sirvió esta lección? Compártela con tu equipo.</span>
              <div className="ml-auto"><ShareMenu url={shareUrl} title={l.title} text={l.summary} /></div>
            </div>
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
        </div>
      {justDone && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-primary bg-card px-5 py-3 text-sm shadow-xl">
          ✓ Lección completada: terminaste el tutorial.
        </div>
      )}
    </article>
  );
}

function Panel({ k, tab, children }: { k: Tab; tab: Tab; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`panel-${k}`} aria-labelledby={`tab-${k}`} data-tab={k} hidden={tab !== k}>
      {children}
    </div>
  );
}
