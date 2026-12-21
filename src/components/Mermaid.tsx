import { useEffect, useRef, useState, type ReactNode } from "react";

let seq = 0;
let ready: Promise<typeof import("mermaid").default> | null = null;

/** Loads mermaid once (its own chunk, only when a diagram is on screen) themed with the brand tokens. */
function load() {
  ready ??= import("mermaid").then(({ default: mermaid }) => {
    const css = getComputedStyle(document.documentElement);
    const v = (n: string) => css.getPropertyValue(`--color-${n}`).trim();
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      fontFamily: "Inter Variable, system-ui, sans-serif",
      themeVariables: {
        darkMode: true,
        background: v("bg"),
        primaryColor: v("secondary"),
        primaryTextColor: v("ink"),
        primaryBorderColor: v("primary"),
        secondaryColor: v("pill"),
        tertiaryColor: v("card"),
        lineColor: v("muted-ink"),
        textColor: v("ink"),
        edgeLabelBackground: v("card"),
        clusterBkg: v("card"),
        actorBkg: v("secondary"),
        actorBorder: v("primary"),
        actorTextColor: v("ink"),
        signalColor: v("muted-ink"),
        signalTextColor: v("ink"),
        labelBoxBkgColor: v("card"),
        noteBkgColor: v("pill"),
        noteTextColor: v("ink"),
        fontSize: "15px",
      },
    });
    return mermaid;
  });
  return ready;
}

/** Starts loading mermaid ahead of time (when a written lesson is on screen), so diagrams draw sooner. */
export function preloadMermaid() {
  if (typeof window !== "undefined") void load().catch(() => { ready = null; });
}

// mermaid.render is not safe to run twice at once: diagrams draw one after another.
let queue: Promise<unknown> = Promise.resolve();
function draw(code: string): Promise<string> {
  const job = queue.then(async () => {
    const m = await load();
    try {
      return (await m.render(`mmd-${++seq}`, code)).svg;
    } catch {
      return (await m.render(`mmd-${++seq}`, code)).svg; // one retry: a transient failure is not a broken diagram
    }
  });
  queue = job.catch(() => {});
  return job;
}

/** A mermaid diagram drawn in the browser. The pre-rendered page (and anyone without JavaScript) gets `fallback`,
 *  readable text with the same content; the SVG replaces it once it is drawn. */
export function Mermaid({ code, title, fallback }: { code: string; title: string; fallback: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let live = true;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      draw(code)
        .then((svg) => { if (live) setSvg(svg); })
        .catch((e) => console.error("[academy] no se pudo dibujar el diagrama", title, e)); // the text version stays
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => { live = false; io.disconnect(); };
  }, [code, title]);
  return (
    <div ref={box}>
      {svg ? (
        <div role="img" aria-label={title} className="mermaid-svg flex justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : fallback}
    </div>
  );
}
