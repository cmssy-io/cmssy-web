import { useEffect, useId, useRef } from "react";
import css from "./help.module.css";

export function Buoy() {
  const id = useId();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement?.parentElement;
    if (!canvas || !hero) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./scene").then(({ mount }) => {
      if (!cancelled) dispose = mount(canvas, hero);
    }).catch(() => { /* Keep the SVG on devices without WebGL. */ });
    return () => { cancelled = true; dispose?.(); };
  }, []);
  return <div className={css.art} aria-hidden="true">
    <canvas ref={ref}/>
    <svg viewBox="0 0 400 320">
    <defs>
      <linearGradient id={id+"depth"} x2=".28" y2="1">
        <stop stopColor="#f4fbff"/><stop offset=".54" stopColor="#a1bbd7"/><stop offset="1" stopColor="#627fa3"/>
      </linearGradient>
      <linearGradient id={id+"face"} x2=".38" y2="1">
        <stop stopColor="white"/><stop offset=".6" stopColor="#f1f8ff"/><stop offset="1" stopColor="#c6d9f3"/>
      </linearGradient>
      <linearGradient id={id+"blue"} x2=".6" y2="1">
        <stop stopColor="#56e4ff"/><stop offset=".5" stopColor="#00adf5"/><stop offset="1" stopColor="#0068cb"/>
      </linearGradient>
    </defs>
    <g className={css.float}>
      <g transform="translate(200 144) rotate(-23) scale(1 .86)">
        <g fill="none">
          <circle r="134" stroke="#718aa7" strokeWidth="7"/>
          <circle r="134" stroke="#e4f2ff" strokeWidth="5" strokeDasharray="3 1"/>
          <g transform="translate(-8 16)">
            <circle r="89" stroke={`url(#${id}depth)`} strokeWidth="69"/>
            <circle r="89" stroke="#065eb8" strokeWidth="70" pathLength="100" strokeDasharray="9 16" strokeDashoffset="4.5"/>
          </g>
          <circle r="89" stroke={`url(#${id}face)`} strokeWidth="69"/>
          <circle r="89" stroke={`url(#${id}blue)`} strokeWidth="70" pathLength="100" strokeDasharray="9 16" strokeDashoffset="4.5"/>
          <circle r="118" stroke="white" opacity=".45" strokeWidth="2"/>
          <circle r="57" stroke="#43567a" opacity=".14" strokeWidth="4"/>
          <path d="M-94 -36 A101 101 0 0 1 36 -94" stroke="white" strokeWidth="8" opacity=".55" strokeLinecap="round"/>
        </g>
        {[0,90,180,270].map(angle=><rect key={angle} transform={`rotate(${angle})`} x="-11" y="-140" width="22" height="27" rx="6" fill={`url(#${id}blue)`}/>)}
      </g>
    </g>
    </svg>
  </div>;
}
