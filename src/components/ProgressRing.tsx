export function ProgressRing({ percent, color, size = 48, label }: { percent: number; color: string; size?: number; label: string }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={label}>
      <circle cx="24" cy="24" r={r} fill="none" stroke="var(--color-line)" strokeWidth="4" />
      <circle
        cx="24" cy="24" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} transform="rotate(-90 24 24)"
        style={{ transition: "stroke-dashoffset .6s ease" }}
      />
      <text x="24" y="28" textAnchor="middle" fontSize="11" fill="var(--color-ink)" fontWeight="600">{percent}%</text>
    </svg>
  );
}
