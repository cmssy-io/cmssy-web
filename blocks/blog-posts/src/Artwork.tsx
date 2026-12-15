export function Artwork({ variant, slug }: { variant?: string; slug?: string }) {
  // A stable print per article, shared between its cover and the next-post preview.
  const seed = Array.from(slug ?? "").reduce((n,c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const twist = slug ? 1.6 + (seed % 44) / 10 : 3.2;
  const radius = slug ? 14 + (seed % 70) : 26;
  return (
    <svg viewBox="0 0 300 230" fill="none" stroke="currentColor" strokeWidth="2.5">
      {Array.from({ length: 28 }, (_, i) => {
        if (variant === "mint") {
          const lift = seed % 85;
          return <path key={i} d={`M-12 ${58+i*6} Q${75+lift} ${-100+lift+i*9},150 ${105+i*3} T312 ${76+i*4}`}/>;
        }
        if (variant === "peach") return <ellipse key={i} cx="150" cy="115" rx="122" ry={48+seed%34} transform={`rotate(${i * 6.43 + seed%180} 150 115)`}/>;
        if (variant === "violet") return <circle key={i} cx={110+i*3} cy="115" r={90-i*1.9} transform={`rotate(${i*twist*2+seed%180} 150 115)`}/>;
        return <rect key={i} x={46+i*2.7} y={11+i*2.7} width={208-i*5.4} height={208-i*5.4}
          rx={radius-i*.45} transform={`rotate(${i*twist-15} 150 115)`} />;
      })}
    </svg>
  );
}
