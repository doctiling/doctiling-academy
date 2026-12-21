/**
 * Academy mark: the Doctiling four tiles (marketing/marca/tokens.json → logo.onDark) under a mortarboard.
 * Drawn for the dark header; public/favicon.svg is the same drawing on its own dark square.
 */
export function Logo({ size = 28 }: { size?: number }) {
  const tiles = ["#3A4E61", "#798A75", "#B0B7A8", "#BE4037"];
  const pos = [[22, 44], [52, 44], [22, 70], [52, 70]];
  return (
    <svg width={size} height={size} viewBox="4 4 92 92" aria-hidden="true">
      {pos.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="26" height="22" rx="5" fill={tiles[i]} />
      ))}
      <path d="M50 8 L93 25 L50 42 L7 25 Z" fill="#E8E2D9" />
      <path d="M28 33.5 L50 42 L72 33.5 L72 40 Q50 48 28 40 Z" fill="#C2B3A3" />
      <path d="M50 25 L84 29 L84 46" fill="none" stroke="#BE4037" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="80.5" y="44" width="7" height="10" rx="2" fill="#BE4037" />
      <circle cx="50" cy="25" r="3.2" fill="#BE4037" />
    </svg>
  );
}
