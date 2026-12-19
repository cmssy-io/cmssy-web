"use client";

import { usePathname } from "next/navigation";
import { reportHref } from "@/lib/broken-link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, LifeBuoy, Store } from "lucide-react";
import { CmssyLink } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import type { notFoundProps } from "./block";
import css from "./not-found.module.css";

const icons = { docs: BookOpen, demos: Store, help: LifeBuoy };

function Numerals() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const section = canvas?.closest("section");
    if (!canvas || !section) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./numerals").then(({ mount }) => {
      if (!cancelled) dispose = mount(canvas, section);
    }).catch(() => { /* Keep the typographic version without WebGL. */ });
    return () => { cancelled = true; dispose?.(); };
  }, []);
  return <canvas ref={ref} aria-hidden="true"/>;
}

export default function NotFound({content:c, context}: BlockProps<typeof notFoundProps>) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  return <section className={css.page}>
    <div className="container">
      {c.heading && <div className={css.art}>
        {c.heading === "404" && <Numerals/>}
        <span>{c.heading}</span>
      </div>}
      {c.title && <BlockHeading block="not-found" content={c} context={context}
        fallback="h1" className={css.title}>{c.title}</BlockHeading>}
      {c.description && <p className={css.description}>{c.description}</p>}
      <div className={css.actions}>
        {c.primaryButtonText && c.primaryButtonUrl &&
          <CmssyLink className={css.primary} href={c.primaryButtonUrl}>
            {c.primaryButtonText}<ArrowUpRight size={19}/>
          </CmssyLink>}
        {c.secondaryButtonText && c.secondaryButtonUrl &&
          <CmssyLink href={ready && pathname ? reportHref(c.secondaryButtonUrl, pathname) : c.secondaryButtonUrl}>
            {c.secondaryButtonText}<ArrowRight size={17}/>
          </CmssyLink>}
      </div>
      {!!c.links?.length && <nav aria-label={c.linksLabel} className={css.links}>
        {c.links.map((link,i)=>{
          const Icon = icons[link.icon ?? "docs"] ?? BookOpen;
          return link.url && <CmssyLink key={i} href={link.url}>
            <Icon size={23} strokeWidth={1.7}/>
            <span><strong>{link.title}</strong>{link.description}</span>
            <ArrowRight size={17}/>
          </CmssyLink>;
        })}
      </nav>}
    </div>
  </section>;
}
