"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUpRight, ChevronsLeftRight, Menu } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import { ActionLink } from "@/components/action-link";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink } from "@/components/cmssy-locale";
import type { heroProps } from "./block";
import css from "./project.module.css";

type Props = Pick<BlockProps<typeof heroProps>, "content" | "context">;

function Comparison({ projects }: { projects: NonNullable<Props["content"]["projects"]> }) {
  const examples = projects.examples?.filter(item => mediaUrl(item.image)) ?? [];
  const [selected, setSelected] = useState(0);
  const [split, setSplit] = useState<number>();
  const index = examples[selected] ? selected : 0;
  const item = examples[index];
  if (!item) return null;
  const src = mediaUrl(item.image)!;

  return (
    <div className={css.comparison}>
      <div className={css.tabs}>
        {examples.map((example, i) => (
          <button type="button" key={i} aria-pressed={i === index}
            onClick={() => { setSelected(i); setSplit(undefined); }}>
            {example.label}
          </button>
        ))}
      </div>
      <div className={css.frame} key={src} data-layout={item.layout}
        data-intro={split === undefined} style={{ "--cut": (split ?? 24) + "%", "--position": (split ?? 24) + "cqw" } as CSSProperties}>
        <div className={css.design} aria-live="polite">
          <Image fill src={src} unoptimized priority alt="" />
          <div className={css.brand}>{item.name}<Menu/></div>
          <div className={css.headline}>{item.title}</div>
          <div className={css.caption}>{item.caption}<ArrowUpRight/></div>
        </div>
        <div className={css.drawing} aria-hidden>
          <div className={css.brand}>{item.name}<Menu/></div>
          <svg className={css.wire} viewBox="0 0 100 100" preserveAspectRatio="none">
            <path vectorEffect="non-scaling-stroke" d="M0 0L100 100M100 0L0 100"/>
          </svg>
          <div className={css.headline}>{item.title}</div>
          <div className={css.caption}>{item.caption}<ArrowUpRight/></div>
        </div>
        <div className={css.line}><ChevronsLeftRight/></div>
        <input type="range" min={0} max={100} value={split ?? 24} aria-label={projects.slider}
          onChange={event => setSplit(event.target.valueAsNumber)}/>
      </div>
      <div className={css.legend}><span>{projects.before}</span><span>{projects.after}</span></div>
    </div>
  );
}

export function ProjectHero({ content, context }: Props) {
  const { projects, trustNote, headlineLead, headlineAccent, headlineTail, subheading,
    primaryButtonText, primaryButtonUrl, secondaryButtonText, secondaryButtonUrl } = content;
  return (
    <section className={css.hero}>
      <Container className={css.wrap}>
        <div>
          <div className={css.kicker}>{trustNote}</div>
          <BlockHeading block="hero" fallback="h1" content={content} context={context} className={css.title}>
            {headlineLead} <span>{headlineAccent}</span>{headlineTail}
          </BlockHeading>
          <p>{subheading}</p>
          <div className={css.actions}>
            {primaryButtonText && primaryButtonUrl && <ActionLink label={primaryButtonText} href={primaryButtonUrl}/>}
            {secondaryButtonUrl && <CmssyLink href={secondaryButtonUrl}>{secondaryButtonText}<ArrowDown size={16}/></CmssyLink>}
          </div>
        </div>
        {projects && <Comparison projects={projects}/>}
      </Container>
    </section>
  );
}
