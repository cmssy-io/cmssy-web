"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, Check, ImageIcon, RotateCcw, Type } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import { ActionLink } from "@/components/action-link";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink } from "@/components/cmssy-locale";
import type { heroProps } from "./block";
import css from "./studio.module.css";

type Props = Pick<BlockProps<typeof heroProps>, "content" | "context">;

function CoverStudio({ studio }: { studio: NonNullable<Props["content"]["studio"]> }) {
  const [selected, select] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const covers = (studio.covers ?? []).filter(c => mediaUrl(c.image));
  const index = covers[selected] ? selected : 0;
  const cover = covers[index];
  const src = mediaUrl(cover?.image) ?? "";
  const key = src + index + cover?.title;
  const title = drafts[key] ?? cover?.title ?? "";
  const root = useRef<HTMLDivElement>(null);
  const [typing, setTyping] = useState("");
  const [interacted, takeControl] = useState(false);

  useEffect(() => {
    const node = root.current;
    if (!node || !src || interacted || !studio.suffix || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const letters = Array.from(" " + studio.suffix.trim()).slice(0, Math.max(0, 18 - title.length));
    const timers: number[] = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      letters.forEach((_, i) => {
        timers.push(window.setTimeout(() => setTyping(letters.slice(0, i + 1).join("")), 850 + i * 105));
        timers.push(window.setTimeout(() => setTyping(letters.slice(0, -i - 1).join("")), 2100 + letters.length * 105 + i * 60));
      });
    }, { threshold: .55 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [interacted, studio.suffix, title.length, src]);

  useEffect(() => {
    const announce = () => document.dispatchEvent(new CustomEvent("cmssy:cover", { detail: { title, src } }));
    announce();
    document.addEventListener("cmssy:request-cover", announce);
    return () => document.removeEventListener("cmssy:request-cover", announce);
  }, [title, src]);

  if (!cover) return null;
  const stop = () => takeControl(true);
  const display = interacted ? title : title + typing;
  const emWidth = Array.from(display).reduce(
    (sum, char) => sum + (/[MWmw]/.test(char) || char.codePointAt(0)! > 0x24f ? 1 : /[A-Z]/.test(char) ? .75 : .55), 0,
  );
  return (
    <div ref={root} className={css.studio} onFocusCapture={stop} onPointerDown={stop} data-typing={!interacted && !!typing}>
      <div className={css.art}>
        <Image key={src} src={src} fill unoptimized priority alt="" />
        <div className={css.mast}><b>{studio.name}</b><span>{String(index + 1).padStart(2, "0")} / {String(covers.length).padStart(2, "0")}</span></div>
        <div key={index} className={css.cover}>
          <small>{cover.category}</small>
          <div className={css.selection} style={{ fontSize: Math.min(16, 78 / (emWidth + .2)) + "cqw" }}>
            <i/><i/><i/><i/>{display || " "}
          </div>
        </div>
      </div>
      <div className={css.inspector}>
        <label>
          <Type size={16} aria-hidden />
          <input aria-label={studio.titleLabel} maxLength={18} value={display}
            placeholder={studio.titleLabel}
            onChange={e => setDrafts({ ...drafts, [key]: e.target.value })} />
        </label>
        <button type="button" className={css.reset} title={studio.reset} aria-label={studio.reset}
          onClick={() => { select(0); setDrafts({}); }}><RotateCcw size={16}/></button>
        <div role="group" aria-label={studio.label} className={css.picker}>
          <span><ImageIcon size={16}/>{studio.label}</span>
          {covers.map((item, i) => (
            <button type="button" key={i} aria-pressed={i === index} aria-label={item.title}
              onClick={() => select(i)}>
              <Image src={mediaUrl(item.image)!} unoptimized fill alt="" />
              {i === index && <Check size={17} strokeWidth={3}/>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StudioHero({ content, context }: Props) {
  const { headlineLead, headlineAccent, headlineTail, subheading, studio, trustNote,
    primaryButtonText, primaryButtonUrl, secondaryButtonText, secondaryButtonUrl } = content;
  return (
    <section className={css.hero}>
      <Container className={css.layout}>
        <div className={css.copy}>
          {trustNote && <div className={css.kicker}>{trustNote}</div>}
          <BlockHeading block="hero" content={content} context={context} fallback="h1" className={css.title}>
            {headlineLead} <span>{headlineAccent}</span>{headlineTail && " " + headlineTail}
          </BlockHeading>
          {subheading && <p>{subheading}</p>}
          <div className={css.actions}>
            {primaryButtonUrl && primaryButtonText && <ActionLink label={primaryButtonText} href={primaryButtonUrl}/>}
            {secondaryButtonUrl && secondaryButtonText &&
              <CmssyLink href={secondaryButtonUrl}>{secondaryButtonText}<ArrowDown size={17}/></CmssyLink>}
          </div>
        </div>
        {studio && <CoverStudio key={context?.locale?.current} studio={studio}/>}
      </Container>
    </section>
  );
}
