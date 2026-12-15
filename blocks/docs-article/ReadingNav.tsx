"use client";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TocItem } from "@/lib/toc";
import css from "./reading.module.css";

export function ReadingNav({ items, title }: { items: TocItem[]; title?: string }) {
  const meter = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const mobile = useRef<HTMLDetailsElement>(null);
  const [active, setActive] = useState("");
  useEffect(() => {
    const bar = meter.current;
    const article = bar?.parentElement?.querySelector("article");
    if (!bar || !article) return;
    const headings = items.map(i => document.getElementById(i.id)).filter(h => h !== null);
    let frame = 0;
    function update() {
      frame = 0;
      if (!bar || !article) return;
      const rect = article.getBoundingClientRect();
      const checkpoint = Math.max(108, window.innerHeight * .22);
      const progress = Math.min(1, Math.max(0, (checkpoint - rect.top) /
        Math.max(1, rect.height - innerHeight + checkpoint)));
      bar.style.transform = "scaleX(" + progress + ")";
      let id = "";
      for (const h of headings) {
        if (progress < 1 && h.getBoundingClientRect().top > checkpoint) break;
        id = h.id;
      }
      setActive(id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  useEffect(() => {
    const panel = rail.current;
    const link = panel?.querySelector('[aria-current="location"]');
    if (!panel || !link) return;
    const bounds = panel.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.top < bounds.top + (panel.firstElementChild?.clientHeight ?? 0) || item.bottom > bounds.bottom) {
      panel.scrollTop += item.top - bounds.top - bounds.height / 3;
    }
  }, [active]);

  const links = <nav aria-label={title}>
    {items.map(item => <a key={item.id} href={`#${item.id}`}
      aria-current={active === item.id ? "location" : undefined}
      onClick={() => { if (mobile.current) mobile.current.open = false; }}>
      {item.text}
    </a>)}
  </nav>;
  return <>
    <div ref={meter} aria-hidden className={css.progress}/>
    {items.length > 0 && <>
      <aside ref={rail} className={css.rail}><strong>{title}</strong>{links}</aside>
      {title && <details className={css.mobile} ref={mobile}>
        <summary>{title}<ChevronDown size={18} aria-hidden/></summary>
        {links}
      </details>}
    </>}
  </>;
}
