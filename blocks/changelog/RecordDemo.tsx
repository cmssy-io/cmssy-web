"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, SquarePen } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import type { changelogProps } from "./block";
import css from "./demo.module.css";

type Demo = NonNullable<BlockProps<typeof changelogProps>["content"]["recordDemo"]>;

export function RecordDemo({ demo }: { demo: Demo }) {
  const panel = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(demo.before);
  const [run, setRun] = useState(0);
  const editing = useRef(false);

  useEffect(() => {
    const element = panel.current;
    if (!element || !demo.before || !demo.after) return;
    let timer: ReturnType<typeof setTimeout>;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const before = Array.from(demo.before);
    const after = Array.from(demo.after);
    let common = 0;
    while (common < before.length && before[common] === after[common]) common++;
    let length = before.length;
    let deleting = length > common;
    function tick() {
      if (editing.current) return;
      if (motion.matches) {
        setTitle(demo.after);
        return;
      }
      if (deleting) {
        length--;
        setTitle(before.slice(0, length).join(""));
        deleting = length > common;
        timer = setTimeout(tick, deleting ? 75 : 320);
      } else if (length < after.length) {
        length++;
        setTitle(after.slice(0, length).join(""));
        timer = setTimeout(tick, 115);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (motion.matches && !run) return;
      timer = setTimeout(tick, run ? 250 : 700);
    }, { threshold: .55 });
    observer.observe(element);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [demo.before, demo.after, run]);

  return (
    <div className={css.demo} ref={panel}>
      <div className={css.cover} aria-hidden="true">
        <div className={css.facade}>
          {Array.from({ length: 10 }, (_, i) => <i key={i} style={{height: 100 - i * 6 + "%"}} />)}
        </div>
        <span>{demo.preview}</span>
        <strong>{title}</strong>
      </div>
      <div className={css.editor}>
        <div className={css.bar}>
          <SquarePen size={16} aria-hidden />{demo.record}
          <button type="button" aria-label={demo.replay} title={demo.replay}
            onClick={() => { editing.current = false; setTitle(demo.before); setRun(n => n + 1); }}>
            <RotateCcw size={15} aria-hidden />
          </button>
        </div>
        <label>{demo.field}
          <input value={title ?? ""} maxLength={32}
            onFocus={() => { editing.current = true; }}
            onChange={event => { editing.current = true; setTitle(event.target.value); }} />
        </label>
      </div>
    </div>
  );
}
