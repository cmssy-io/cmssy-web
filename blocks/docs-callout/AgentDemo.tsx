"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, LoaderCircle, Play, RotateCcw, Workflow } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import type { docsCalloutProps } from "./block";
import css from "./agent.module.css";

type Simulation = BlockProps<typeof docsCalloutProps>["content"]["simulation"];

export function AgentDemo({ title, html, simulation }: {
  title?: string;
  html: string;
  simulation?: Simulation;
}) {
  const steps = simulation?.steps ?? [];
  const [count, setCount] = useState(-1);
  const running = count >= 0 && count < steps.length;
  const done = count >= steps.length;
  const completed = steps.slice(0, Math.max(0, count)).reverse();
  const initial = mediaUrl(steps[0]?.image);
  const src = mediaUrl(completed.find(step => mediaUrl(step.image))?.image) || initial;
  const heading = completed.find(step => step.title)?.title ?? steps[0]?.title;
  const status = done ? simulation?.done : running ? steps[count]?.label : simulation?.ready;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setCount(count + 1), 1150);
    return () => clearTimeout(timer);
  }, [count, running]);

  return (
    <aside className={css.band}>
      <Container className={css.layout}>
        <div>
          <div className={css.kicker}><Workflow size={19}/>{title}</div>
          <div className={css.prompt} dangerouslySetInnerHTML={{ __html: html }}/>
          {!!steps.length && simulation?.run && (
            <button type="button" aria-disabled={running} onClick={() => {
              if (!running) setCount(matchMedia("(prefers-reduced-motion: reduce)").matches ? steps.length : 0);
            }}>
              {done ? <RotateCcw size={16}/> : <Play size={16}/>}
              {done ? simulation.replay || simulation.run : simulation.run}
            </button>
          )}
        </div>
        {!!steps.length && (
          <div className={css.trace} data-running={running}>
            <ol>
              {steps.map((step, i) => (
                <li key={i} data-active={i === count} data-complete={i < count}>
                  <span>{i < count ? <Check size={16}/> : i === count ? <LoaderCircle size={16}/> : i + 1}</span>
                  <b>{step.label}</b><code>{step.tool}</code>
                </li>
              ))}
            </ol>
            <div className={css.output} data-done={done} data-step={count}>
              {initial && <Image src={initial} unoptimized fill alt=""/>}
              {src && src !== initial && <Image key={src} className={css.reveal} src={src} unoptimized fill alt=""/>}
              {running && <i key={count} aria-hidden/>}
              {heading && <strong key={heading}>{heading}</strong>}
              <span role="status">{status}</span>
            </div>
          </div>
        )}
      </Container>
    </aside>
  );
}
