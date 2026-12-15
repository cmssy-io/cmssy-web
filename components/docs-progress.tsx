"use client";

import { useEffect, useRef } from "react";

export function DocsProgress() {
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = line.current;
    const main = bar?.closest(".docs-frame")?.querySelector("main");
    if (!bar || !main) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = main.getBoundingClientRect();
      const top = bar.getBoundingClientRect().bottom;
      const length = bounds.height - (innerHeight - top);
      const ratio = length > 0 ? Math.min(1, Math.max(0, (top - bounds.top) / length)) : 0;
      bar.style.transform = "scaleX(" + ratio + ")";
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(main);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={line} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-elektryk" />;
}
