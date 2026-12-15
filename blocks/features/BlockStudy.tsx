// Axonometric studies of the same block. Each row is a layer, back to front.
// [x, y, half-width, depth, accent]
type Slab = [number, number, number, number, boolean?];

const studies: Slab[][] = [
  [[52, 44, 38, 6], [52, 31, 38, 6], [52, 18, 38, 6, true]],
  [[52, 22, 18, 20], [32, 32, 18, 20], [72, 32, 18, 20], [52, 42, 18, 20, true]],
  [[28, 38, 12, 12], [52, 25, 12, 25], [76, 10, 12, 40, true]],
  [[52, 15, 15, 11], [19, 32, 15, 11], [85, 32, 15, 11], [52, 49, 15, 11, true]],
  [[52, 42, 40, 6], [52, 26, 28, 8], [52, 12, 16, 8, true]],
  [[28, 25, 20, 24], [52, 30, 20, 24], [76, 35, 20, 24, true]],
];

export function BlockStudy({ index }: { index: number }) {
  return (
    <svg viewBox="0 -12 104 88" className="h-20 w-auto self-start text-ink dark:text-paper" aria-hidden="true">
      {studies[index % studies.length].map(([x, y, w, depth, accent], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g
            className={accent ? "study-cap text-elektryk" : "study-layer"}
            stroke="var(--card)"
            strokeWidth="1.25"
            strokeLinejoin="round"
            fill="currentColor"
          >
            <path d={`M${-w} 0 0 ${-w/2} ${w} 0 0 ${w/2}Z`} />
            <path fillOpacity=".72" d={`M${-w} 0 0 ${w/2}v${depth}l${-w} ${-w/2}Z`} />
            <path fillOpacity=".44" d={`M${w} 0 0 ${w/2}v${depth}l${w} ${-w/2}Z`} />
          </g>
        </g>
      ))}
    </svg>
  );
}
