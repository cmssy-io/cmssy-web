"use client";

import { useEffect, useRef } from "react";
import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import { BlockHeading } from "@/components/block-heading";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { Reveal } from "@/components/motion/reveal";
import type { aboutProps } from "./block";
import css from "./process.module.css";

export function Process({content, context}: Pick<BlockProps<typeof aboutProps>, "content" | "context">) {
  const steps = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = steps.current;
    if (!list) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = list.getBoundingClientRect();
      const travel = Math.max(rect.height - 44, window.innerHeight * .42);
      const progress = reduced.matches ? 1 : (window.innerHeight * .78 - rect.top) / travel;
      const items = Array.from(list.children) as HTMLElement[];
      items.forEach((element, index) => {
        const part = progress * Math.max(1, items.length - 1) - index;
        element.style.setProperty("--progress", String(Math.max(0, Math.min(1, part))));
        element.dataset.reached = String(part >= 0);
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  return (
    <section className={css.process}>
      <Container>
        <FigEyebrow dark fig={content.fig ?? ""} label={content.badgeText ?? ""}/>
        <BlockHeading block="about" content={content} context={context} className={css.heading}>
          {content.heading} {content.headingHighlight}
        </BlockHeading>
        <ol ref={steps} className={css.steps}>
          {content.values?.map((value, i) => (
            <li key={i}>
              <Reveal index={i}>
                <span>{String(i + 1).padStart(2,"0")}</span>
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </Reveal>
            </li>
          ))}
        </ol>
        <div className={css.ownership}>
          <div><h3>{content.missionHeading}</h3><p>{content.missionText}</p></div>
          {content.showTechStack && <div>
            <h4>{content.techStackHeading}</h4>
            <ul>{content.techStack?.map((item, i) => <li key={i} title={item.category}>{item.name}</li>)}</ul>
          </div>}
        </div>
      </Container>
    </section>
  );
}
