"use client";
import { useEffect, useRef, useState } from "react";

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TocSidebarProps {
  items: TocItem[];
  title?: string;
}

export function TocSidebar({ items, title }: TocSidebarProps) {
  const sidebar = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    const rail = sidebar.current;
    const article = rail?.parentElement?.previousElementSibling;
    if (!rail || !article) return;
    const headings = Array.from(article.querySelectorAll("h2[id]"));
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!rail.clientHeight) return;
      const threshold = parseFloat(getComputedStyle(rail).top) + 32;
      let id = "";
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > threshold) break;
        id = heading.id;
      }
      if (article.getBoundingClientRect().bottom <= innerHeight && headings.length)
        id = headings[headings.length - 1].id;
      setActiveId(id);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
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
    const rail = sidebar.current;
    const link = rail?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!rail || !link) return;
    if (link.offsetTop < rail.scrollTop || link.offsetTop + link.offsetHeight > rail.scrollTop + rail.clientHeight)
      rail.scrollTop = link.offsetTop - rail.clientHeight / 3;
  }, [activeId]);

  return (
    <aside className="hidden xl:block w-56 shrink-0">
      <div ref={sidebar} className="sticky top-[calc(var(--site-chrome,4rem)+var(--docs-area-tabs,0px)+1rem)] max-h-[calc(100dvh-var(--site-chrome,4rem)-var(--docs-area-tabs,0px)-2rem)] overflow-y-auto overscroll-contain">
        {title && (
          <p className="mb-3 text-small font-semibold text-foreground">
            {title}
          </p>
        )}
        <nav aria-label={title} className="border-l border-border">
          {items.map((item) => (
            <a
              key={item.id}
              aria-current={activeId === item.id ? "location" : undefined}
              href={`#${item.id}`}
              className={`
                -ml-px block border-l-2 py-1.5 pr-2 text-sm leading-5 [overflow-wrap:anywhere] transition-colors
                pl-3
                ${
                  activeId === item.id
                    ? "border-elektryk bg-primary/5 font-medium text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }
              `}
            >
              {item.text}
            </a>
          ))}
        </nav>
      </div>
    </aside>
  );
}
