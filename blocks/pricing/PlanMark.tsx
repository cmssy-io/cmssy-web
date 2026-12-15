import css from "./pricing.module.css";

// Back to front, in isometric screen coordinates.
const builds = [
  [[32, 38], [32, 19]],
  [[32, 30], [16, 38], [48, 38], [32, 46], [16, 22], [48, 18]],
  [[32, 30], [16, 38], [48, 38], [32, 46], [32, 14], [16, 22], [48, 22], [32, 30], [32, 10]],
];

export function PlanMark({ level }: { level: number }) {
  const cubes = builds[level];
  return (
    <svg viewBox="0 -6 64 72" className={css.mark} aria-hidden="true">
      {cubes.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}
          className={i === cubes.length - 1 ? css.accent : undefined}>
          <g strokeLinejoin="round" strokeWidth=".8" stroke="var(--surface)">
            <path d="M-16 0 0 8V24L-16 16Z" fill="currentColor" />
            <path d="M16 0 0 8V24L16 16Z" fill="var(--side)" />
            <path d="M-16 0 0 -8 16 0 0 8Z" fill="var(--top)" />
          </g>
        </g>
      ))}
    </svg>
  );
}
