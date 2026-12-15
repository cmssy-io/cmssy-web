"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bug, ChevronDown, Layers, Link2, Search, X, Zap } from "lucide-react";
import { CmssyLink } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import type { changelogProps } from "./block";
import css from "./changelog.module.css";

const categories = [
  { type: "feature", label: "featureLabel", icon: Layers },
  { type: "improvement", label: "improvementLabel", icon: Zap },
  { type: "bugfix", label: "bugfixLabel", icon: Bug },
] as const;

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l");
const anchor = (version: string) => "v" + version.replace(/[^\w.-]/g, "-");

export default function Changelog({ content, context }: BlockProps<typeof changelogProps>) {
  const entries = content.entries ?? [];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [preview, setPreview] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const chartLink = useRef<HTMLAnchorElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const terms = normalize(query.trim()).split(/\s+/);
  const matches = entries.filter(entry => {
    const text = normalize([`v${entry.version}`, entry.date, entry.title,
      ...(entry.changes ?? []).map(change => change.text)].join(" "));
    return terms.every(term => text.includes(term));
  });
  const results = matches.filter(entry => !filter || entry.type === filter);
  const active = entries[preview] ?? entries[0];
  const max = Math.max(1, ...entries.map(entry => entry.changes?.length ?? 0));

  const reset = useCallback(() => {
    setQuery("");
    setFilter("");
  }, []);

  const jump = useCallback((id: string) => {
    reset();
    setExpanded(old => ({ ...old, [id]: true }));
    requestAnimationFrame(() => {
      const row = document.getElementById(id);
      row?.scrollIntoView({ block: "start" });
      row?.querySelector("summary")?.focus({ preventScroll: true });
    });
  }, [reset]);

  const versions = entries.map(e => anchor(e.version)).join(" ");
  useEffect(() => {
    const follow = () => {
      const id = location.hash.slice(1);
      if (id && versions.split(" ").includes(id)) jump(id);
    };
    const frame = requestAnimationFrame(follow);
    window.addEventListener("hashchange", follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", follow);
    };
  }, [jump, versions]);

  return (
    <section className={css.log}>
      <Container>
        <div className={css.hero}>
          <div>
            {content.badge && <p className={css.badge}>{content.badge}</p>}
            <BlockHeading block="changelog" content={content} context={context} fallback="h1" className={css.title}>
              {content.heading} {content.headingHighlight}
            </BlockHeading>
            {content.description && <p className={css.lead}>{content.description}</p>}
          </div>
          {active && <figure className={css.chart}>
            <figcaption>
              {content.chartLabel}
              <span>v{active.version} · {active.changes?.length ?? 0}</span>
            </figcaption>
            <div className={css.plot}>
              <div aria-hidden="true" className={css.bars}>
                {entries.map((entry, index) => (
                  <span key={index} data-current={entry === active}
                    style={{ animationDelay: Math.min(34, entries.length - index) * 12 + "ms" }}>
                    {(entry.changes ?? []).map((_, i) => <i key={i} style={{height: `calc(${100 / max}% - 2px)`}} />)}
                  </span>
                ))}
              </div>
              <input aria-label={content.chartLabel} type="range" min={0} max={entries.length - 1}
                value={entries.length - 1 - entries.indexOf(active)}
                aria-valuetext={`v${active.version} · ${active.title}`}
                onChange={event => setPreview(entries.length - 1 - event.currentTarget.valueAsNumber)}
                onPointerMove={event => {
                  if (event.pointerType !== "mouse") return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const position = Math.floor((event.clientX - rect.left) / rect.width * entries.length);
                  setPreview(Math.max(0, Math.min(entries.length - 1, entries.length - 1 - position)));
                }}
                onKeyDown={event => {
                  if (event.key === "Enter") chartLink.current?.click();
                }} />
            </div>
            <div className={css.axis} aria-hidden="true">
              {entries.length > 1 && <span>v{entries[entries.length - 1].version}</span>}
              <span>v{entries[0].version}</span>
            </div>
            <a ref={chartLink} href={"#" + anchor(active.version)}
              onClick={() => { if (location.hash === "#" + anchor(active.version)) jump(anchor(active.version)); }}>
              <span>{active.title}</span><ArrowDownRight size={18} aria-hidden />
            </a>
          </figure>}
        </div>

        <div className={css.body}>
          <aside className={css.tools}>
            <div className={css.search}>
              <Search size={18} aria-hidden />
              <input ref={search} type="search" value={query} aria-label={content.searchLabel}
                placeholder={content.searchLabel} onChange={event => setQuery(event.target.value)} />
              {(query || filter) && <button aria-label={content.resetLabel} onClick={() => {reset(); search.current?.focus();}}><X size={16} /></button>}
            </div>
            <div className={css.filters}>
              <button aria-pressed={!filter} onClick={() => setFilter("")}>
                {content.allLabel}<span>{matches.length}</span>
              </button>
              {categories.map(({type, label, icon: Icon}) => (
                <button key={type} aria-pressed={filter === type} onClick={() => setFilter(type)}>
                  <Icon size={16} aria-hidden />{content[label]}<span>{matches.filter(e => e.type === type).length}</span>
                </button>
              ))}
            </div>
            {content.showSubscribe && content.subscribeButtonUrl && content.subscribeButtonText &&
              <div className={css.follow}>
                {content.subscribeText && <p>{content.subscribeText}</p>}
                <CmssyLink href={content.subscribeButtonUrl}>{content.subscribeButtonText}<ArrowUpRight size={16} aria-hidden /></CmssyLink>
              </div>}
          </aside>

          <div>
            {!results.length && <div role="status" className={css.empty}>
              <p>{content.emptyLabel}</p>
              <button onClick={() => {reset(); search.current?.focus();}}>{content.resetLabel}</button>
            </div>}
            <ol className={css.entries}>
              {results.map((entry, index) => {
                const id = anchor(entry.version);
                const latest = entry === entries[0];
                const category = categories.find(c => c.type === entry.type) ?? categories[0];
                const open = expanded[id] ?? (query.trim() ? true : index === 0);
                return (
                  <li id={id} key={id} className={css.release}>
                    <details open={open}>
                      <summary onClick={event => {
                        event.preventDefault();
                        setExpanded(old => ({...old, [id]: !open}));
                      }}>
                        <span className={css.meta}>
                          <strong>v{entry.version}</strong>
                          {latest && content.latestLabel && <span className={css.latest}>{content.latestLabel}</span>}
                          <span>{entry.date}</span>
                        </span>
                        <h2>{entry.title}</h2>
                        <ChevronDown className={css.chevron} size={21} aria-hidden />
                      </summary>
                      <div className={css.notes}>
                        <ul>
                          {(entry.changes ?? []).map((change, i) => <li key={i}>
                            {change.link ? <CmssyLink href={change.link}>{change.text}</CmssyLink> : change.text}
                          </li>)}
                        </ul>
                        <div className={css.foot}>
                          <category.icon size={16} aria-hidden />{content[category.label]}
                          <a href={"#" + id} onClick={() => { if (location.hash === "#" + id) jump(id); }}><Link2 size={16} aria-hidden />{content.linkLabel}</a>
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}
