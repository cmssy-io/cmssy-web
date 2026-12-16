"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, ArrowRight, ArrowUpRight, BookOpen, Boxes, Braces, ChevronDown, CreditCard, Files, Grid2X2, LoaderCircle, Link2, Check, Mail, Search, UserRound, X } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink } from "@/components/cmssy-locale";
import { JsonLd } from "@/components/json-ld";
import { rankMatches, type DocsSearchItem } from "@/lib/docs-search-rank";
import { EMPTY_BODIES, useBodyIndex } from "@/lib/use-docs-index";
import type { helpProps } from "./block";
import { Buoy } from "./Buoy";
import { matchesHelp, words } from "./search";
import css from "./help.module.css";

const icons = { pages: Files, code: Braces, account: UserRound, content: Boxes, billing: CreditCard };

function CopyLink({ anchor, copy, copied, manual }: {
  anchor: string; copy?: string; copied?: string; manual?: string;
}) {
  const [done, setDone] = useState(false);
  const [fallback, setFallback] = useState("");
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(timer);
  }, [done]);
  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.hash = anchor;
    try {
      await navigator.clipboard.writeText(url.href);
      setDone(true);
    } catch {
      setFallback(url.href);
    }
  }
  if (fallback) return <label>{manual}<input readOnly value={fallback} onFocus={e => e.target.select()}/></label>;
  return <button type="button" onClick={share} aria-live="polite">
    {done ? <Check size={16}/> : <Link2 size={16}/>}{done ? copied : copy}
  </button>;
}

export default function Help({ content: c, context, data }: BlockProps<typeof helpProps, DocsSearchItem[]>) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const groups = c.groups ?? [];
  const topics = [{title:c.all,icon:undefined},...groups];
  const terms = words(query);
  const searching = terms.length > 0;
  const bodies = useBodyIndex(searching && !!data?.length, context?.locale.current);
  const solutions = groups.flatMap((group, i) =>
    (group.solutions ?? []).map((s, j) => ({ ...s, id: i + "-" + j, topic: i, category: group.title })));
  const matches = solutions.filter(s => {
    if (!searching) return topic === -1 || topic === s.topic;
    return matchesHelp([s.question, s.answer, s.keywords, s.category].join(" "), terms);
  });
  const candidates = searching ? data?.filter(item =>
    matchesHelp([item.label, item.section, item.slug, item.description, bodies?.get(item.slug)].join(" "), terms)
  ) : undefined;
  const articles = candidates?.length ? rankMatches(candidates, bodies ?? EMPTY_BODIES, terms.join(" "), 6) : [];
  const loading = searching && !!data?.length && !bodies;

  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if ((e.target as Element)?.closest("input,textarea,select,[contenteditable]") || document.querySelector("dialog[open],[aria-modal=true]")) return;
      e.preventDefault();
      input.current?.focus();
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  useEffect(() => {
    let frame = 0;
    function openLinkedAnswer() {
      const id = location.hash.slice(1);
      if (!id.startsWith("answer-")) return;
      setQuery("");
      setTopic(-1);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (!(target instanceof HTMLDetailsElement) || !list.current?.contains(target)) return;
        list.current.dataset.jumping = "true";
        for (const item of list.current.querySelectorAll("details")) item.open = item === target;
        target.scrollIntoView({ block: "start", behavior: "instant" });
        delete list.current.dataset.jumping;
      });
    }
    openLinkedAnswer();
    window.addEventListener("hashchange", openLinkedAnswer);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openLinkedAnswer);
    };
  }, []);

  function search(value: string) {
    setQuery(value);
    setTopic(-1);
    input.current?.focus();
  }

  function chooseTopic(index: number) {
    setTopic(index);
    setQuery("");
  }

  return <section className={css.help}>
    {solutions.length > 0 && <JsonLd data={{
      "@context":"https://schema.org", "@type":"FAQPage",
      mainEntity: solutions.map(s => ({ "@type":"Question", name:s.question, acceptedAnswer:{ "@type":"Answer", text:s.answer } })),
    }}/>}
    <div className={css.hero}>
      <div className={`container ${css.intro}`}>
        <div>
          <div className={css.label}>{c.eyebrow}</div>
          <BlockHeading block="help" content={c} context={context} fallback="h1" className={css.heading}>{c.heading}</BlockHeading>
          <div className={css.search} role="search">
            <Search aria-hidden size={22}/>
            <input ref={input} value={query} aria-label={c.search} placeholder={c.search}
              onKeyDown={event => { if (event.key === "Escape") search(""); }}
              onChange={event => { setQuery(event.target.value); setTopic(-1); }}/>
            {query ? <button type="button" onClick={()=>search("")} aria-label={c.clear}><X size={19}/></button> : <kbd aria-hidden>/</kbd>}
          </div>
          <div className={css.suggestions}>
            {c.suggestions?.map(({term},i)=>term && <button type="button" key={i} onClick={()=>search(term)}>{term}</button>)}
          </div>
        </div>
        <Buoy/>
      </div>
    </div>
    <div className={`container ${css.layout}`}>
      <aside className={css.side}>
        <nav aria-label={c.topics}>
          <label className={css.picker}>
            <Grid2X2 size={18} aria-hidden/>
            <select aria-label={c.topics} value={searching ? "search" : topic}
              onChange={event => chooseTopic(Number(event.target.value))}>
              {searching && <option value="search" disabled>{c.topics}</option>}
              {topics.map((item,i)=><option key={i} value={i-1}>{item.title}</option>)}
            </select>
            <ChevronDown size={18} aria-hidden/>
          </label>
          {topics.map((group,i)=>{
            const Icon = group.icon ? icons[group.icon] ?? Files : Grid2X2;
            return <button key={i} type="button" aria-pressed={!searching && topic===i-1}
              onClick={()=>chooseTopic(i-1)}>
              <Icon size={18}/>{group.title}
            </button>;
          })}
        </nav>
        <div className={css.resources}>
          {c.docsUrl && <CmssyLink href={c.docsUrl}><BookOpen size={17}/>{c.docs}<ArrowRight size={15}/></CmssyLink>}
          {c.statusUrl && <CmssyLink href={c.statusUrl}><Activity size={17}/>{c.status}<ArrowUpRight size={15}/></CmssyLink>}
        </div>
      </aside>
      <div className={css.content}>
        <h2 aria-live="polite">{searching ? c.results : groups[topic]?.title ?? c.all}
          <span>{matches.length + articles.length}</span>
        </h2>
        <div ref={list} key={searching ? query.trim() : topic}>
          {matches.map((s,i)=><details id={s.anchor ? "answer-"+s.anchor : undefined} key={s.id} className={css.solution} open={i===0}>
            <summary><span>{s.question}</span><ChevronDown size={20}/></summary>
            <div className={css.answer}>
              <ol>{s.answer?.split(/\r?\n/).filter(Boolean).map((line,j)=><li key={j}>{line}</li>)}</ol>
              <div className={css.actions}>
              {s.url && <CmssyLink href={s.url}>{s.action || c.guide}<ArrowRight size={16}/></CmssyLink>}
              {s.anchor && c.copy && <CopyLink anchor={"answer-"+s.anchor} copy={c.copy} copied={c.copied} manual={c.manual}/>}
              </div>
            </div>
          </details>)}
        </div>
        {articles.length>0 && <div className={css.guides}>
          <h3>{c.docs}</h3>
          {articles.map(item=><CmssyLink key={item.slug} href={item.slug}>
            <div><strong>{item.label}</strong><p>{item.snippet || item.description}</p></div><ArrowRight size={18}/>
          </CmssyLink>)}
        </div>}
        {loading && <LoaderCircle aria-hidden className="my-5 motion-safe:animate-spin"/>}
        {!loading && !matches.length && !articles.length && <div className={css.empty}>
          <h3>{c.empty}</h3><p>{c.hint}</p>
          <button type="button" onClick={()=>search("")}>{c.clear}</button>
        </div>}
        <div className={css.support}>
          <span className={css.envelope} aria-hidden="true"><i/></span>
          <h3>{c.support}</h3><p>{c.description}</p>
          <div>{c.contactUrl && <CmssyLink href={c.contactUrl}>{c.contact}<ArrowUpRight size={17}/></CmssyLink>}
            {c.email && <a href={`mailto:${c.email}`}><Mail size={17}/>{c.email}</a>}</div>
        </div>
      </div>
    </div>
  </section>;
}
