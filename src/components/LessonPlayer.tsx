import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router";
import { clock, type LessonExtra } from "../lessonExtra";
import { lessonsOf, type Lesson, type Pathway } from "../content";

export type Which = "tutorial" | "demo";
/** What the page asks the player to do; `seq` makes repeated requests (same time) count. */
export interface PlayRequest { which: Which; t: number; play: boolean; seq: number }

const NEXT_SECONDS = 8;

export interface Player {
  which: Which;
  vid: string | null | undefined;
  ids: Record<Which, string | null | undefined>;
  frame: RefObject<HTMLIFrameElement | null>;
  src: { vid: string; start: number; seq: number } | null;
  playing: boolean;
  time: number;
  /** Length of what is playing, once the player reports it (0 before). */
  duration: number;
  ended: boolean;
  listen: () => void;
  dismissEnded: () => void;
}

/** The YouTube player behind a facade: nothing loads from youtube-nocookie.com until the first request to play;
 *  the iframe is driven with postMessage (no API script) to seek and to know the time and the end. */
export function usePlayer(videoId: string | null, demoVideoId: string | null | undefined, req: PlayRequest): Player {
  const ids: Record<Which, string | null | undefined> = { tutorial: videoId, demo: demoVideoId };
  const which: Which = req.which === "demo" && demoVideoId ? "demo" : "tutorial";
  const vid = ids[which];
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<Player["src"]>(null);
  const [ready, setReady] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [ended, setEnded] = useState(false);
  // Another lesson: start from its cover. Nothing of the previous video (ended, time, loaded iframe) carries over —
  // otherwise «A continuación» showed at once and played the new lesson's demo.
  const [lessonVideo, setLessonVideo] = useState(videoId);
  if (lessonVideo !== videoId) {
    setLessonVideo(videoId);
    setSrc(null);
    setReady(false);
    setTime(0);
    setDuration(0);
    setEnded(false);
  }
  const post = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), "*");

  useEffect(() => {
    if (!req.play || !vid) return;
    setEnded(false);
    if (src?.vid === vid && ready) { post("seekTo", [req.t, true]); post("playVideo"); }
    else { setReady(false); setTime(req.t); setDuration(0); setSrc({ vid, start: Math.floor(req.t), seq: req.seq }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req.seq]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || typeof e.data !== "string") return;
      let m: { event?: string; info?: { currentTime?: number; duration?: number; playerState?: number } | number };
      try { m = JSON.parse(e.data); } catch { return; }
      setReady(true);
      const info = m.info;
      if (typeof info === "object" && info) {
        if (typeof info.currentTime === "number") setTime(info.currentTime);
        if (typeof info.duration === "number" && info.duration > 0) setDuration(info.duration);
        if (info.playerState === 0) setEnded(true);
        else if (info.playerState === 1) setEnded(false);
      } else if (m.event === "onStateChange" && info === 0) setEnded(true);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const listen = () => {
    let n = 0;
    const tick = () => {
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
      if (++n < 8) setTimeout(tick, 250);
    };
    tick();
  };

  return { which, vid, ids, frame, src, playing: !!src && src.vid === vid, time, duration, ended, listen, dismissEnded: () => setEnded(false) };
}

/** The stage: the video as large as the window allows, on a dark band; the live demo is offered when the tutorial ends. */
export function PlayerStage({ player, title, req, onRequest, onRead }: { player: Player; title: string; req: PlayRequest; onRequest: (w: Which, t: number) => void; onRead?: () => void }) {
  const { which, vid, src, playing, frame, listen } = player;
  const label = which === "demo" ? `${title} · demo en vivo` : title;
  return (
    <div className="bg-black">
      <div className="relative mx-auto aspect-video" style={{ width: "min(100%, calc((100vh - 9rem) * 16 / 9))" }}>
        {!vid ? (
          <div className="glow-bg flex h-full flex-col items-center justify-center text-center" data-testid="video-pending">
            <span className="rounded-full bg-pill px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">Video en producción</span>
            <p className="mt-3 max-w-sm px-6 text-sm text-muted-ink">Mientras tanto, la lección completa está aquí abajo.</p>
          </div>
        ) : playing && src ? (
          <iframe
            key={`${src.vid}-${src.seq}`}
            ref={frame}
            onLoad={listen}
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${src.vid}?autoplay=1&rel=0&enablejsapi=1&start=${src.start}`}
            title={label}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => onRequest(which, req.which === which ? req.t : 0)} className="group relative block h-full w-full" aria-label={`Reproducir video: ${label}`}>
            <img src={`https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`} onError={(e) => { e.currentTarget.src = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`; }} alt="" className="h-full w-full object-cover opacity-85 transition group-hover:opacity-100" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-ink shadow-lg transition group-hover:scale-110">
                <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
              </span>
            </span>
          </button>
        )}
        {player.ended && which === "tutorial" && player.ids.demo && (
          <UpNext onGo={() => onRequest("demo", 0)} onCancel={player.dismissEnded} onRead={onRead && (() => { player.dismissEnded(); onRead(); })} thumb={player.ids.demo} />
        )}
      </div>
    </div>
  );
}

type SideTab = "contenido" | "capitulos" | "transcripcion";

/** The side panel: the pathway's lessons (with the current one's two videos), and the chapters and transcript of
 *  whatever is playing — clickable, the current line highlighted. */
export function LessonSidebar({
  pathway, lesson, extra, player, isDone, onToggle, onRequest, onRead, readMinutes,
}: {
  pathway: Pathway;
  lesson: Lesson;
  extra?: LessonExtra;
  player: Player;
  isDone: (id: string) => boolean;
  onToggle: (id: string) => void;
  onRequest: (w: Which, t: number) => void;
  /** Opens the written lesson (shown as the last step of the current lesson). */
  onRead?: () => void;
  readMinutes?: number;
}) {
  const [tab, setTab] = useState<SideTab>("contenido");
  const track = extra?.[player.which];
  const now = player.playing ? player.time : -1;
  const all = lessonsOf(pathway);
  const doneCount = all.filter((x) => isDone(x.id)).length;
  return (
    <div className="flex h-full flex-col bg-card">
      <div role="tablist" aria-label="Panel" className="flex gap-1 border-b border-line px-3 pt-2">
        {([["contenido", "Contenido"], ["capitulos", "Capítulos"], ["transcripcion", "Transcripción"]] as const).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`px-3 py-3 text-sm ${tab === k ? "border-b-2 border-primary font-medium text-ink" : "text-muted-ink hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        {tab === "contenido" ? (
          <div className="h-full overflow-y-auto">
            <p className="border-b border-line px-4 py-3 text-xs text-muted-ink">
              <Link to={`/rutas/${pathway.id}`} className="font-medium text-ink hover:underline">{pathway.title}</Link>
              <span className="mt-0.5 block">{doneCount} / {all.length} lecciones completadas</span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round((doneCount / all.length) * 100)}%` }} />
              </span>
            </p>
            {pathway.modules.map((m, mi) => (
              <section key={m.id} aria-label={m.title}>
                <p className="bg-secondary px-4 py-2 text-sm font-semibold">Módulo {mi + 1}: {m.title}</p>
                <ol>
                  {m.lessons.map((lid) => {
                    const x = all.find((y) => y.id === lid);
                    if (!x) return null;
                    const current = x.id === lesson.id;
                    return (
                      <li key={x.id} className={`border-b border-line/60 ${current ? "bg-pill" : ""}`}>
                        <div className="flex gap-3 px-4 py-3 text-sm hover:bg-muted">
                          {isDone(x.id) ? (
                            // Done lessons can be unmarked here; marking needs the tutorial seen.
                            <button
                              type="button"
                              aria-label={`Desmarcar «${x.title}»`}
                              title="Desmarcar"
                              onClick={() => onToggle(x.id)}
                              className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-primary bg-primary text-[10px] text-primary-ink transition hover:brightness-110"
                            >
                              ✓
                            </button>
                          ) : (
                            <span aria-label="Pendiente" title="Se marca al terminar el tutorial" className="mt-0.5 h-4 w-4 shrink-0 rounded border border-line" />
                          )}
                          <Link to={`/lecciones/${x.id}`} aria-current={current ? "page" : undefined} className="min-w-0 flex-1">
                            <span className={`block ${current ? "font-medium text-ink" : "text-muted-ink"}`}>{x.title}</span>
                            <span className="text-xs text-muted-ink">▶ {x.minutes} min{x.demoVideoId ? " · + demo en vivo" : ""}</span>
                          </Link>
                        </div>
                        {current && (
                          <ol aria-label="Videos de la lección" className="pb-2 pl-11 pr-3">
                            {(["tutorial", "demo"] as const).filter((w) => player.ids[w]).map((w, i) => (
                              <li key={w}>
                                <button
                                  type="button"
                                  onClick={() => onRequest(w, 0)}
                                  aria-current={player.which === w ? "true" : undefined}
                                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${player.which === w ? "text-primary" : "text-muted-ink hover:text-ink"}`}
                                >
                                  <span className="w-4 text-xs">{player.which === w && player.playing ? "▶" : `${i + 1}.`}</span>
                                  {w === "tutorial" ? `Tutorial · ${x.minutes} min` : `Demo en vivo en Doctiling · ${demoMinutes(extra)}`}
                                </button>
                              </li>
                            ))}
                            {onRead && (
                              <li>
                                <button type="button" onClick={onRead} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-muted-ink hover:text-ink">
                                  <span className="w-4 text-xs">📖</span>
                                  Lección escrita{readMinutes ? ` · ${readMinutes} min de lectura` : ""}
                                </button>
                              </li>
                            )}
                          </ol>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        ) : !track ? (
          <p className="p-4 text-sm text-muted-ink">Cargando…</p>
        ) : (
          <>
            <p className="border-b border-line px-4 py-2 text-xs text-muted-ink">{player.which === "demo" ? "Demo en vivo en Doctiling" : "Tutorial"}</p>
            {tab === "capitulos" ? (
              <Lines items={track.chapters.map((c) => ({ t: c.t, text: c.title }))} now={now} onPick={(t) => onRequest(player.which, t)} label="Capítulos" />
            ) : (
              <Lines items={track.transcript} now={now} onPick={(t) => onRequest(player.which, t)} label="Transcripción" dense />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function demoMinutes(extra?: LessonExtra) {
  const last = extra?.demo.transcript.at(-1)?.t;
  return last ? `${Math.max(1, Math.round((last + 5) / 60))} min` : "demo";
}

function Lines({ items, now, onPick, label, dense }: { items: { t: number; text: string }[]; now: number; onPick: (t: number) => void; label: string; dense?: boolean }) {
  const box = useRef<HTMLOListElement>(null);
  let active = -1;
  if (now >= 0) for (let i = 0; i < items.length; i++) if (items[i].t <= now + 0.3) active = i;
  useEffect(() => {
    const el = box.current?.children[active] as HTMLElement | undefined;
    if (el && box.current) box.current.scrollTop = el.offsetTop - box.current.clientHeight / 3;
  }, [active]);
  return (
    <ol ref={box} aria-label={label} className="relative h-[calc(100%-2rem)] overflow-y-auto p-2">
      {items.map((c, i) => (
        <li key={`${c.t}-${i}`}>
          <button
            type="button"
            onClick={() => onPick(c.t)}
            aria-current={i === active ? "true" : undefined}
            className={`flex w-full gap-3 rounded-lg px-2 text-left transition ${dense ? "py-1.5 text-sm" : "py-2.5"} ${i === active ? "bg-pill text-ink" : "text-muted-ink hover:bg-muted hover:text-ink"}`}
          >
            <span className="w-10 shrink-0 pt-px text-xs tabular-nums text-primary">{clock(c.t)}</span>
            <span>{c.text}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function UpNext({ onGo, onCancel, onRead, thumb }: { onGo: () => void; onCancel: () => void; onRead?: () => void; thumb: string }) {
  const [left, setLeft] = useState(NEXT_SECONDS);
  useEffect(() => {
    if (left <= 0) { onGo(); return; }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-bg/90 p-6" role="dialog" aria-label="A continuación">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="text-xs font-medium uppercase tracking-wider text-primary">A continuación · en {left} s</span>
        <img src={`https://i.ytimg.com/vi/${thumb}/mqdefault.jpg`} alt="" className="mt-3 w-64 rounded-lg border border-line" />
        <p className="mt-3 font-display text-2xl font-semibold">Demo en vivo en Doctiling</p>
        <p className="mt-1 text-sm text-muted-ink">Lo que acabas de aprender, hecho en el producto.</p>
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={onGo} className="rounded-full bg-primary px-5 py-2 font-medium text-primary-ink">Ver la demo</button>
          <button type="button" onClick={onCancel} className="rounded-full border border-line px-5 py-2 text-muted-ink hover:text-ink">Cancelar</button>
        </div>
        {onRead && (
          <button type="button" onClick={onRead} className="mt-4 text-sm text-primary underline underline-offset-4">
            📖 O lee la lección escrita: ejemplos, diagramas y errores comunes
          </button>
        )}
      </div>
    </div>
  );
}
