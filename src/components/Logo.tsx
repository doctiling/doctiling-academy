/** Four-tile mark, onDark variant (marketing/marca/tokens.json → logo.onDark). */
export function Logo({ size = 28 }: { size?: number }) {
  const tiles = ["#3A4E61", "#798A75", "#B0B7A8", "#BE4037"];
  const pos = [[0, 0], [1, 0], [0, 1], [1, 1]];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {pos.map(([x, y], i) => (
        <rect key={i} x={6 + x * 47} y={6 + y * 47} width="41" height="41" rx="8" fill={tiles[i]} />
      ))}
    </svg>
  );
}
