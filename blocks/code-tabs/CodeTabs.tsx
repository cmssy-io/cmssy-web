"use client";

import { useId, useState } from "react";
import { ArrowRight, Check, Copy, FileCode2, RotateCcw, Terminal } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { highlightCode } from "@/components/code-snippet";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import type { codeTabsProps } from "./block";
import css from "./studio.module.css";

type Props = BlockProps<typeof codeTabsProps>;
type Tab = NonNullable<Props["content"]["tabs"]>[number];

function Output({ tab }: { tab: Tab }) {
  if (tab.view === "page") return (
    <div className={css.browser}>
      <div className={css.address}><i />{tab.address}</div>
      <div className={css.canvas}>
        <strong>{tab.result?.replace(/(\w)-(?=\w)/g, "$1\u2011")}</strong>
        {tab.button && <span>{tab.button}</span>}
        <div aria-hidden="true" className={css.model}><i/><i/><i/></div>
      </div>
    </div>
  );
  if (tab.view === "agent") return (
    <div className={css.reply}>
      {tab.operation && <code><Check size={16}/> {tab.operation}</code>}
      <pre>{tab.result}</pre>
    </div>
  );
  return <pre className={css.json}>{highlightCode(tab.result ?? "")}</pre>;
}

function Example({ tab, content }: { tab: Tab; content: Props["content"] }) {
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<"copied" | "manual">();
  const agent = tab.view === "agent";
  const Icon = agent ? Terminal : FileCode2;
  const CopyIcon = status === "copied" ? Check : Copy;
  const label = status === "copied" ? content.copiedLabel :
    status === "manual" ? content.manualLabel : content.copyLabel;

  async function copy() {
    try {
      await navigator.clipboard.writeText(tab.code);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <>
      <div className={css.source}>
        <div className={css.bar}>
          <Icon size={16} aria-hidden="true" />
          <span>{tab.comment}</span>
          {content.copyLabel && (
            <button type="button" onClick={copy} onBlur={() => setStatus(undefined)} aria-live="polite">
              <CopyIcon size={15} aria-hidden="true"/>{label || content.copyLabel}
            </button>
          )}
        </div>
        {agent ? <p className={css.prompt}>{tab.code}</p> :
          <pre className={css.code}><code>{(tab.code ?? "").split("\n").map((line,i) => (
            <span className={css.line} key={i}><span aria-hidden="true" className={css.number}>{i + 1}</span>{highlightCode(line)}{"\n"}</span>
          ))}</code></pre>}
      </div>
      {tab.result && (
        <div className={css.output}>
          <div className={css.bar}>
            <i aria-hidden="true"/><span>{tab.resultLabel}</span>
            {content.replayLabel && <button className={css.replay} type="button" aria-label={content.replayLabel}
              title={content.replayLabel} onClick={() => setRun(n => n + 1)}><RotateCcw size={16}/></button>}
          </div>
          <div key={run} className={css.stage}>
            <div className={css.signal} aria-hidden="true"><ArrowRight size={17}/></div>
            <Output tab={tab}/>
          </div>
        </div>
      )}
    </>
  );
}

export default function CodeTabs({ content, context }: Props) {
  const { fig = "", eyebrow = "", heading = "", description, tabs = [], equalHeight = true } = content;
  const [active, setActive] = useState(0);
  const id = useId();
  if (!tabs.length) return <Container className="py-6"><div data-block="code-tabs-empty"/></Container>;
  const current = Math.min(active, tabs.length - 1);

  return (
    <section id="code" className="bg-background py-section">
      <Container>
        <FigEyebrow fig={fig} label={eyebrow}/>
        <div className={css.intro}>
          <BlockHeading block="code-tabs" content={content} context={context}
            className="font-heading text-h2 font-bold text-foreground text-balance">{heading}</BlockHeading>
          {description && <p className="text-lead text-muted-foreground">{description}</p>}
        </div>
        <div className={css.studio}>
          <div className={css.tabs} role="tablist" aria-label={heading}>
            {tabs.map((tab,i) => {
              const logo = mediaUrl(tab.logo);
              return <button key={i} type="button" role="tab" id={id+i}
                aria-selected={current === i} aria-controls={id+"panel"+i} tabIndex={current === i ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={e => {
                  const next = { ArrowRight: (i+1)%tabs.length, ArrowLeft: (i+tabs.length-1)%tabs.length,
                    Home: 0, End: tabs.length-1 }[e.key];
                  if (next === undefined) return;
                  e.preventDefault();
                  setActive(next);
                  document.getElementById(id+next)?.focus();
                }}>
                {logo && <img src={logo} alt="" width={18} height={18}/>}
                {tab.label}
              </button>;
            })}
          </div>
          <div className={css.panels}>
            {tabs.map((tab,i) => (
              <div role="tabpanel" key={i} className={css.panel} id={id+"panel"+i}
                aria-labelledby={id+i} aria-hidden={i !== current} inert={i !== current}
                hidden={i !== current && !equalHeight} data-result={!!tab.result}>
                <Example key={String(i === current)} tab={tab} content={content}/>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
