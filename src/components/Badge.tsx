import type { Pathway } from "../content";
import { ACCENT_COLOR } from "../content";

/** Pathway badge: a medallion, greyed until earned. */
export function Badge({ pathway, earned, size = 96 }: { pathway: Pathway; earned: boolean; size?: number }) {
  const color = earned ? ACCENT_COLOR[pathway.accent] : "var(--color-line)";
  return (
    <div className="flex flex-col items-center text-center" data-testid="badge" data-earned={earned}>
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="var(--color-card)" stroke={color} strokeWidth="4" />
        <polygon points="50,18 78,34 78,66 50,82 22,66 22,34" fill={earned ? color : "var(--color-muted)"} opacity={earned ? 0.9 : 1} />
        {earned ? (
          <path d="M36 51 l10 10 l19 -21" fill="none" stroke="var(--color-bg)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M42 48 v-6 a8 8 0 0 1 16 0 v6 M38 48 h24 v16 h-24 z" fill="none" stroke="var(--color-muted-ink)" strokeWidth="4" strokeLinejoin="round" />
        )}
      </svg>
      <p className="mt-2 font-display text-lg font-semibold">Insignia «{pathway.badge.name}»</p>
      <p className="mt-1 max-w-xs text-sm text-muted-ink">
        {earned ? `¡Ganada! ${pathway.badge.description}` : pathway.badge.description}
      </p>
    </div>
  );
}
