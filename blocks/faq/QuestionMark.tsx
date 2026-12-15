import { useEffect, useId, useRef } from "react";
import css from "./faq.module.css";

// Each segment has a curved front and an extrusion facing the top left.
// Draw the lower segments first so their upper faces sit behind the arch.
const segments = [
  "M12 82 H57 C59 57 73 46 95 46 C118 46 130 58 130 76 H175 C175 29 144 3 96 3 C46 3 14 31 12 82Z",
  "M130 80 C129 96 117 103 98 115 L80 127 L110 160 L130 147 C157 131 174 114 175 80Z",
  "M77 130 C66 140 63 154 63 177 Q63 181 67 181 H104 Q108 181 108 177 L108 163 Z",
  "M70 200 H101 Q108 200 108 207 V238 Q108 245 101 245 H70 Q63 245 63 238 V207 Q63 200 70 200Z",
].reverse();

export function QuestionMark() {
  const gradient = useId();
  const art = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const element = art.current;
    if (!element || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.classList.add(css.assemble);
      observer.disconnect();
    }, { threshold: .35 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <svg ref={art} className={css.art} viewBox="0 0 230 320" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="130" y2="230">
          <stop stopColor="#92e7ff" />
          <stop offset=".35" stopColor="#24bbff" />
          <stop offset=".75" stopColor="#008be1" />
          <stop offset="1" stopColor="#0060b6" />
        </linearGradient>
        <linearGradient id={gradient + "-edge"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="150" y2="35">
          <stop stopColor="#005aa2" />
          <stop offset=".28" stopColor="#0086d2" />
          <stop offset=".6" stopColor="#61d6ff" />
          <stop offset="1" stopColor="#0476bd" />
        </linearGradient>
        <radialGradient id={gradient + "-shadow"}>
          <stop stopColor="#006aa8" stopOpacity=".32" />
          <stop offset="1" stopColor="#0077b6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="104" cy="298" rx="82" ry="12" fill={`url(#${gradient}-shadow)`} />
      <g transform="translate(30 55) skewY(-12)">
        {segments.map((path, i) => (
          <g key={path} className={i === 0 ? css.dot : css.cube}
            style={{ animationDelay: `${i * 90}ms` }}>
            <path id={gradient + i} d={path} fill={`url(#${gradient}-edge)`}
              transform="translate(-23 -20)" />
            {Array.from({ length: 23 }, (_, step) => (
              <use key={step} href={`#${gradient}${i}`} x={step + 1} y={(step + 1) * 20 / 23} />
            ))}
            <path d={path} fill={`url(#${gradient})`} stroke="#c0f1ff" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        ))}
      </g>
    </svg>
  );
}
