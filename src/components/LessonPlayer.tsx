import { useEffect, useRef, useState } from "react";
import { clock, type LessonExtra, type Track } from "../lessonExtra";

export type Which = "tutorial" | "demo";
/** What the page asks the player to do; `seq` makes repeated requests (same time) count. */
export interface PlayRequest { which: Which; t: number; play: boolean; seq: number }

const NEXT_SECONDS = 8;

/** Lesson player: the tutorial, then its live demo («anexo») offered when the tutorial ends; beside it, the
 *  chapters and the transcript of whatever is playing — both clickable. YouTube stays behind a facade: nothing
 *  loads from youtube-nocookie.com until the first click; the iframe is driven with postMessage (no API script). */
export function LessonPlayer({
  title, videoId, demoVideoId, minutes, extra, req, onRequest,
}: {
  title: string;
  videoId: string | null;
  demoVideoId?: string | null;
  minutes: number;
  extra?: LessonExtra;
  req: PlayRequest;
  onRequest: (which: Which, t: number, play?: boolean) => void;
}) {
  const ids: Record<Which, string | null | undefined> = { tutorial: videoId, demo: demoVideoId };
  const which: Which = req.which === "demo" && demoVideoId ? "demo" : "tutorial";
  const vid = ids[which];
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<{ vid: string; start: number; seq: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [time, setTime] = useState(0);
  const [ended, setEnded] = useState(false);
  const [tab, setTab] = useState<"capitulos" | "transcripcion">("capitulos");
  const post = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), "*");

  // Requests from the page (chapter, transcript line, «▶ 2:15» in the written lesson, next video).
  useEffect(() => {
    if (!req.play || !vid) return;
    setEnded(false);
    if (src?.vid === vid && ready) { post("seekTo", [req.t, true]); post("playVideo"); }
    else { setReady(false); setTime(req.t); setSrc({ vid, start: Math.floor(req.t), seq: req.seq }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req.seq]);

  // Player → page: current time and end of video.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || typeof e.data !== "string") return;
      let m: { event?: string; info?: { currentTime?: number; playerState?: number } | number };
      try { m = JSON.parse(e.data); } catch { return; }
      setReady(true);
      const info = m.info;
      if (typeof info === "object" && info) {
        if (typeof info.currentTime === "number") setTime(info.currentTime);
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

  const track: Track | undefined = extra?.[which];
  const playing = !!src && src.vid === vid;
  const showNext = ended && which === "tutorial" && !!demoVideoId;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-line bg-black">
          {!vid ? (
            <div className="glow-bg flex h-full flex-col items-center justify-center text-center" data-testid="video-pending">
              <span className="rounded-full bg-pill px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">Video en producción</span>
              <p className="mt-3 max-w-sm px-6 text-sm text-muted-ink">Mientras tanto, la lección completa está aquí abajo.</p>
            </div>
          ) : playing ? (
            <iframe
              key={`${src.vid}-${src.seq}`}
              ref={frame}
              onLoad={listen}
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${src.vid}?autoplay=1&rel=0&enablejsapi=1&start=${src.start}`}
              title={which === "demo" ? `${title} · demo en vivo` : title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => onRequest(which, req.which === which ? req.t : 0, true)}
              className="group relative block h-full w-full"
              aria-label={`Reproducir video: ${which === "demo" ? `${title} · demo en vivo` : title}`}
            >
              <img src={`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" loading="lazy" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-ink shadow-lg transition group-hover:scale-110">
                  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                </span>
              </span>
            </button>
          )}
          {showNext && <UpNext onGo={() => onRequest("demo", 0, true)} onCancel={() => setEnded(false)} thumb={demoVideoId!} />}
        </div>
        {vid && (
          <p className="mt-3 text-sm text-muted-ink">
            {which === "tutorial"
              ? <>Tutorial · {minutes} min{demoVideoId && <> · al terminar sigue la <button type="button" className="underline hover:text-ink" onClick={() => onRequest("demo", 0, true)}>demo en vivo en Doctiling</button></>}</>
              : <>Anexo: demo en vivo en Doctiling, sobre una base con datos ficticios · <button type="button" className="underline hover:text-ink" onClick={() => onRequest("tutorial", 0, true)}>volver al tutorial</button></>}
          </p>
        )}
      </div>

      <aside className="relative min-h-80 lg:min-h-0" aria-label="Contenido del video">
        <div className="flex h-full max-h-[28rem] flex-col overflow-hidden rounded-2xl border border-line bg-card lg:absolute lg:inset-0 lg:max-h-none">
          <ol className="border-b border-line p-2" aria-label="Videos de la lección">
            {(["tutorial", "demo"] as const).filter((w) => ids[w]).map((w, i) => (
              <li key={w}>
                <button
                  type="button"
                  onClick={() => onRequest(w, 0, true)}
                  aria-current={which === w ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm transition ${which === w ? "bg-pill" : "hover:bg-muted"}`}
                >
                  <span className="w-4 text-center text-xs text-muted-ink">{which === w && playing ? "▶" : i + 1}</span>
                  <img src={`https://i.ytimg.com/vi/${ids[w]}/mqdefault.jpg`} alt="" className="h-9 w-16 rounded object-cover" loading="lazy" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{w === "tutorial" ? "Tutorial" : "Demo en vivo en Doctiling"}</span>
                    <span className="block text-xs text-muted-ink">{w === "tutorial" ? `${minutes} min · conceptos y código` : `${demoMinutes(extra)} · el anexo, en el producto`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div role="tablist" aria-label="Ver" className="flex gap-1 border-b border-line px-2 pt-2">
            {([["capitulos", "Capítulos"], ["transcripcion", "Transcripción"]] as const).map(([k, label]) => (
              <button
                key={k}
                role="tab"
                type="button"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`rounded-t-lg px-3 py-2 text-sm ${tab === k ? "border-b-2 border-primary font-medium text-ink" : "text-muted-ink hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">
            {!track ? (
              <p className="p-4 text-sm text-muted-ink">Cargando…</p>
            ) : tab === "capitulos" ? (
              <Lines items={track.chapters.map((c) => ({ t: c.t, text: c.title }))} now={playing ? time : -1} onPick={(t) => onRequest(which, t, true)} label="Capítulos" />
            ) : (
              <Lines items={track.transcript} now={playing ? time : -1} onPick={(t) => onRequest(which, t, true)} label="Transcripción" dense />
            )}
          </div>
        </div>
      </aside>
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
    <ol ref={box} aria-label={label} className="relative h-full overflow-y-auto p-2">
      {items.map((c, i) => (
        <li key={`${c.t}-${i}`}>
          <button
            type="button"
            onClick={() => onPick(c.t)}
            aria-current={i === active ? "true" : undefined}
            className={`flex w-full gap-3 rounded-lg px-2 text-left transition ${dense ? "py-1.5 text-sm" : "py-2"} ${i === active ? "bg-pill text-ink" : "text-muted-ink hover:bg-muted hover:text-ink"}`}
          >
            <span className="w-10 shrink-0 pt-px text-xs tabular-nums text-primary">{clock(c.t)}</span>
            <span>{c.text}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function UpNext({ onGo, onCancel, thumb }: { onGo: () => void; onCancel: () => void; thumb: string }) {
  const [left, setLeft] = useState(NEXT_SECONDS);
  useEffect(() => {
    if (left <= 0) { onGo(); return; }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left, onGo]);
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-bg/90 p-6" role="dialog" aria-label="A continuación">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="text-xs font-medium uppercase tracking-wider text-primary">A continuación · en {left} s</span>
        <img src={`https://i.ytimg.com/vi/${thumb}/mqdefault.jpg`} alt="" className="mt-3 w-56 rounded-lg border border-line" />
        <p className="mt-3 font-display text-xl font-semibold">Demo en vivo en Doctiling</p>
        <p className="mt-1 text-sm text-muted-ink">Lo que acabas de aprender, hecho en el producto.</p>
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={onGo} className="rounded-full bg-primary px-5 py-2 font-medium text-primary-ink">Ver la demo</button>
          <button type="button" onClick={onCancel} className="rounded-full border border-line px-5 py-2 text-muted-ink hover:text-ink">Cancelar</button>
        </div>
      </div>
    </div>
  );
}
