import { useState } from "react";

/** US3: YouTube behind a facade — no player (and no YouTube request beyond the thumbnail) until the click. */
export function LessonVideo({ videoId, title }: { videoId: string | null; title: string }) {
  const [playing, setPlaying] = useState(false);

  if (!videoId) {
    return (
      <div className="glow-bg flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-line text-center" data-testid="video-pending">
        <span className="rounded-full bg-pill px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">Video en producción</span>
        <p className="mt-3 max-w-sm px-6 text-sm text-muted-ink">Mientras tanto, la lección completa está aquí abajo.</p>
      </div>
    );
  }

  if (playing) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-2xl border border-line bg-black">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-line bg-card"
      aria-label={`Reproducir video: ${title}`}
    >
      <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" loading="lazy" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-ink shadow-lg transition group-hover:scale-110">
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        </span>
      </span>
    </button>
  );
}
