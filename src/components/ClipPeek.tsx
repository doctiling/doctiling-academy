import { useEffect, useRef, useState } from "react";
import { clock } from "../lessonExtra";
import { track } from "../analytics";

/** Where a timestamp's preview plays: the video, and the lesson (for the anonymous counter). */
export type Peek = { videoId?: string | null; lesson: string };

/**
 * «▶ 0:13» in the written lesson. A click (tap, Enter) opens a small card that plays the video from that second WITH
 * sound, right there — the reader keeps their place; resting the mouse on it (or focusing it) opens the same card
 * muted, a quick look: browsers only allow sound after a click, and sound on a mere hover would startle. «Ver en el
 * video principal» jumps to the main player. Esc, a click outside or leaving closes it. One card at a time, and the
 * player loads only when the card opens.
 */
export function ClipPeek({ t, onSeek, peek }: { t: number; onSeek: (t: number) => void; peek?: Peek }) {
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const [paused, setPaused] = useState(false);
  const [loud, setLoud] = useState(false); // opened by a click: starts with sound
  const timer = useRef<number | undefined>(undefined);
  const box = useRef<HTMLSpanElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const vid = peek?.videoId;

  const later = (fn: () => void, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(fn, ms); };
  const show = () => { if (vid && !open) later(() => { setLoud(false); setOpen(true); }, 300); };
  const hide = () => later(() => setOpen(false), 250);
  const stay = () => window.clearTimeout(timer.current);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) { setSound(false); setPaused(false); setLoud(false); return; }
    if (peek) track(peek.lesson, "clip_previa");
    window.dispatchEvent(new CustomEvent("academy:clip", { detail: box.current })); // one card at a time
    const others = (e: Event) => { if ((e as CustomEvent).detail !== box.current) setOpen(false); };
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("academy:clip", others);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("academy:clip", others);
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open, peek]);

  const command = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), "*");

  // YouTube obeys commands only after the «listening» handshake. Once the player answers, jump to the exact second
  // and play muted: autoplay alone is not reliable (browsers, and `start` is sometimes ignored).
  const started = useRef(false);
  const listen = () => {
    started.current = false;
    let n = 0;
    const tick = () => {
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
      if (!started.current && ++n < 12) window.setTimeout(tick, 250);
    };
    tick();
  };
  useEffect(() => {
    if (!open) return;
    const onMsg = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || typeof e.data !== "string") return;
      let m: { info?: { playerState?: number } | number };
      try { m = JSON.parse(e.data); } catch { return; }
      if (!started.current) {
        started.current = true;
        command(loud ? "unMute" : "mute"); command("seekTo", [t, true]); command("playVideo");
      }
      const state = typeof m.info === "object" && m.info ? m.info.playerState : undefined;
      if (state === 1) setPaused(false);
      else if (state === 2) setPaused(true);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, t, loud]);
  const toggleSound = () => { command(sound ? "mute" : "unMute"); command("playVideo"); setPaused(false); setSound(!sound); };
  const togglePlay = () => { command(paused ? "playVideo" : "pauseVideo"); setPaused(!paused); };

  return (
    <span ref={box} className="relative shrink-0" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) hide(); }}>
      <button
        type="button"
        onClick={() => {
          if (!vid) return onSeek(t);
          stay();
          if (!open) { setLoud(true); setSound(true); setOpen(true); }
          else if (!sound) toggleSound(); // opened muted by the hover: the click turns the sound on
        }}
        className="text-sm tabular-nums text-primary hover:underline"
        aria-label={`Ver en el video desde ${clock(t)}`}
        aria-expanded={vid ? open : undefined}
      >
        ▶ {clock(t)}
      </button>
      {open && vid && (
        <span
          role="dialog"
          aria-label={`Vista previa del video desde ${clock(t)}`}
          onMouseEnter={stay}
          className="absolute right-0 top-full z-30 mt-2 block w-[min(360px,85vw)] overflow-hidden rounded-xl border border-line bg-card shadow-2xl"
        >
          <iframe
            ref={frame}
            title={`Video desde ${clock(t)}`}
            src={`https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&mute=${loud ? 0 : 1}&controls=0&disablekb=1&fs=0&iv_load_policy=3&playsinline=1&rel=0&enablejsapi=1&start=${Math.floor(t)}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            onLoad={listen}
            className="block aspect-video w-full"
          />
          <span className="flex items-center gap-2 px-3 py-2 text-xs">
            <button type="button" onClick={togglePlay} aria-label={paused ? "Seguir" : "Pausar"} className="rounded-full bg-pill px-2.5 py-1 text-ink hover:bg-secondary">{paused ? "▶" : "⏸"}</button>
            <button type="button" onClick={toggleSound} className={sound ? "rounded-full bg-pill px-3 py-1 text-ink hover:bg-secondary" : "animate-pulse rounded-full bg-primary px-3 py-1 font-medium text-bg hover:animate-none"}>{sound ? "🔇 Silenciar" : "🔊 Sin sonido · activar"}</button>
            <button type="button" onClick={() => { setOpen(false); onSeek(t); }} className="ml-auto text-primary hover:underline">Ver en el video principal →</button>
          </span>
        </span>
      )}
    </span>
  );
}
