"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, X } from "lucide-react";
import { CmssyLink } from "./cmssy-locale";
import { DocsProgress } from "./docs-progress";
import { DocsSearch, type DocsSearchItem } from "./docs-search";
import type { DocsArea } from "@/lib/docs-nav";
import type { DocsUi } from "@/lib/docs-ui";

export function DocsAreaTabs({
  root,
  areas,
  activeSlug,
  current,
  searchItems,
  ui,
}: {
  root: { slug: string; label: string };
  areas: DocsArea[];
  activeSlug: string | undefined;
  current: string;
  searchItems: DocsSearchItem[];
  ui: DocsUi;
}) {
  const [visited, setVisited] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const section = areas.find(a => a.slug === activeSlug);
  const { ref: navRef, overflow, measure } = useOverflow<HTMLElement>();

  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector('[aria-current="page"]');
    if (nav && link) {
      const area = nav.getBoundingClientRect();
      const bounds = link.getBoundingClientRect();
      if (bounds.right > area.right - 20 || bounds.left < area.left) {
        nav.scrollLeft += bounds.left - area.left - (area.width - bounds.width) / 2;
      }
    }
    const desktop = matchMedia("(min-width: 768px)");
    const close = () => { if (desktop.matches) menu.current?.close(); };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [activeSlug, navRef]);

  return (
    <div
      className="sticky top-[var(--site-chrome,4rem)] z-40 border-b border-border bg-background"
    >
      {activeSlug && <DocsProgress key={current} />}
      <div className="container flex h-12 items-stretch gap-3 sm:gap-5">
        <button type="button" className="flex items-center gap-2 min-w-0 md:hidden"
          aria-haspopup="dialog" aria-label={[section?.label ?? root.label, ui.navOpen].filter(Boolean).join(" - ")}
          onClick={() => { setVisited(true); menu.current?.showModal(); }}>
          <BookOpen size={17} className="shrink-0 text-primary"/>
          <span className="truncate text-sm font-semibold">{section?.label ?? root.label}</span>
          <ChevronDown size={16} className="shrink-0"/>
        </button>
        <dialog ref={menu} key={current} aria-label={ui.navLabel ?? root.label}
          className="m-0 h-dvh max-h-dvh w-[min(90vw,23rem)] max-w-full bg-background text-foreground backdrop:bg-black/50 overscroll-contain"
          onClick={e => {
            if ((e.target as Element).closest("a") || e.clientX > e.currentTarget.getBoundingClientRect().right) menu.current?.close();
          }}>
          <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background px-5 py-2">
            <CmssyLink className="font-heading font-semibold" href={root.slug}>{root.label}</CmssyLink>
            <button type="button" className="grid size-11 place-items-center" aria-label={ui.navClose} onClick={() => menu.current?.close()}><X size={20}/></button>
          </div>
          <nav className="px-5 pb-10">
            {visited && areas.map(area => (
              <details key={area.slug} open={activeSlug === area.slug} className="group border-b">
                <summary className="flex cursor-pointer items-center justify-between py-4 font-medium">
                  {area.label}<ChevronDown size={16} className="group-open:rotate-180"/>
                </summary>
                <div className="mb-3">
                  {searchItems.filter(item => item.slug === area.slug || item.slug.startsWith(area.slug + "/")).map(item => (
                    <CmssyLink key={item.slug} href={item.slug} aria-current={current === item.slug ? "page" : undefined}
                      className="block rounded-lg px-3 py-3 text-sm text-muted-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary">
                      {item.slug === area.slug && ui.overview ? ui.overview : item.label}
                    </CmssyLink>
                  ))}
                </div>
              </details>
            ))}
          </nav>
        </dialog>
        <CmssyLink
          href={root.slug}
          className="hidden md:flex shrink-0 items-center gap-2.5 font-heading text-[15px] font-semibold text-foreground sm:border-r sm:border-border sm:pr-5"
        >
          <span className="inline-block size-1.5 rounded-[2px] bg-elektryk" />
          <span className="max-sm:sr-only">{root.label}</span>
        </CmssyLink>
        <nav
          ref={navRef}
          aria-label={root.label}
          onScroll={measure}
          data-overflow={overflow}
          className="no-scrollbar -mb-px hidden md:flex min-w-0 gap-0.5 overflow-x-auto data-[overflow=true]:[mask-image:linear-gradient(to_right,black_82%,transparent)]"
        >
          {areas.map((area) => {
            const active = area.slug === activeSlug;
            return (
              <CmssyLink
                key={area.slug}
                href={area.slug}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center border-b-2 px-2.5 text-sm transition-colors duration-[160ms] motion-reduce:transition-none ${
                  active
                    ? "border-elektryk text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {area.label}
              </CmssyLink>
            );
          })}
        </nav>
        <div className="docs-tabs-search ml-auto flex shrink-0 items-center">
          <DocsSearch areas={areas} items={searchItems} label={root.label} ui={ui} compact />
        </div>
      </div>
    </div>
  );
}

function useOverflow<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [overflow, setOverflow] = useState<"false" | "true" | "end">("false");

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    const slack = el.scrollWidth - el.clientWidth;
    if (slack <= 2) return setOverflow("false");
    setOverflow(el.scrollLeft >= slack - 2 ? "end" : "true");
  };

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, overflow, measure };
}
