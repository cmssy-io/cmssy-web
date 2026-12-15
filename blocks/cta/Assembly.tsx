"use client";

import { useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { CmssyMark } from "@/components/cmssy-mark";
import css from "./closing.module.css";

export function Assembly() {
  const ref = useRef<HTMLCanvasElement>(null);
  const near = useInView(ref, { once: true, margin: "320px" });
  useEffect(() => {
    const canvas = ref.current;
    const section = canvas?.closest("section");
    if (!canvas || !section || !near) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./scene").then(({ mount }) => {
      if (!cancelled) dispose = mount(canvas, section);
    }).catch(() => { /* Keep the static mark if WebGL or its chunk is unavailable. */ });
    return () => { cancelled = true; dispose?.(); };
  }, [near]);
  return (
    <div className={css.art} aria-hidden="true">
      <canvas ref={ref} />
      <CmssyMark />
    </div>
  );
}
