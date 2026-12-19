"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, Link2, List, Printer, Search, Settings2, X, ArrowUpRight } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink } from "@/components/cmssy-locale";
import { OPEN_CONSENT_HASH } from "@/lib/consent";
import { localizeHtmlLinks } from "@/lib/localize-html-links";
import { searchTerms } from "@/lib/docs-search-rank";
import { DocumentArt } from "./DocumentArt";
import type { legalProps } from "./block";
import css from "./legal.module.css";

type Props = BlockProps<typeof legalProps, { sections?: string[] }>;

function SectionLink({id, label, copied}: {id:string; label?:string; copied?:string}) {
  const [done,setDone] = useState(false);
  useEffect(()=>{
    if (!done) return;
    const timeout = setTimeout(()=>setDone(false),1800);
    return ()=>clearTimeout(timeout);
  },[done]);
  if (!label) return null;
  return <button type="button" className={css.copy} title={label} aria-label={done ? copied : label}
    onClick={async ()=>{
      const url = new URL(location.pathname,location.origin);
      url.hash = id;
      try {
        await navigator.clipboard.writeText(url.href);
        setDone(true);
      } catch {
        window.prompt(label,url.href);
      }
    }}>
    {done ? <Check size={17}/> : <Link2 size={17}/>}
    <span role="status">{done ? copied : ""}</span>
  </button>;
}

function RichText({ html, fallback }: {html?: string; fallback?: string}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    // Reuse the actual localized headings in the narrow table layout.
    ref.current?.querySelectorAll("table").forEach(table=>{
      const headers = table.tHead?.rows[0]?.cells;
      if (!headers?.length) return;
      for (const body of table.tBodies) {
        for (const row of body.rows) {
          for (const cell of row.cells) {
            cell.dataset.label = headers[cell.cellIndex]?.textContent ?? "";
          }
        }
      }
      table.dataset.labelled = "true";
    });
  },[html]);
  // Only the loader's sanitized output may be rendered as markup.
  return html === undefined ? <p className="whitespace-pre-wrap">{fallback}</p> :
    <div ref={ref} className={css.prose} dangerouslySetInnerHTML={{__html:html}}/>;
}

export default function Legal({ content:c, data, context }: Props) {
  const [active,setActive] = useState(0);
  const [query,setQuery] = useState("");
  const [expanded,setExpanded] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(()=>{
    if (!expanded) return;
    const close = (e:Event)=>{
      if (!nav.current?.contains(e.target as Node)) setExpanded(false);
    };
    document.addEventListener("pointerdown",close);
    document.addEventListener("focusin",close);
    return ()=>{
      document.removeEventListener("pointerdown",close);
      document.removeEventListener("focusin",close);
    };
  },[expanded]);

  const items = c.sections ?? [];
  const terms = searchTerms(query);
  const matches = items.map((item,i)=>({item,i})).filter(({item,i})=>{
    if (!terms.length) return true;
    const text = searchTerms([item.title,data?.sections?.[i] ?? item.content].join(" ").replace(/<[^>]*>/g," ")).join(" ");
    return terms.every(t=>text.includes(t));
  });

  useEffect(()=>{
    const sections = body.current?.querySelectorAll("article");
    if (!sections?.length) return;
    function track(){
      let index=0;
      sections?.forEach((el,i)=>{ if (el.getBoundingClientRect().top<=Math.max(168,innerHeight*.23)) index=i; });
      setActive(index);
    }
    track();
    window.addEventListener("scroll",track,{passive:true});
    window.addEventListener("resize",track);
    return ()=>{window.removeEventListener("scroll",track);window.removeEventListener("resize",track);};
  },[items.length]);

  useEffect(()=>{
    const entry = nav.current?.querySelector<HTMLElement>('[aria-current="location"]');
    const list = entry?.parentElement;
    if (!entry || !list || query || expanded) return;
    const delta = entry.getBoundingClientRect().top-list.getBoundingClientRect().top;
    if(delta<0 || delta+entry.offsetHeight>list.clientHeight) list.scrollTop+=delta-list.clientHeight/2;
  },[active,query,expanded]);

  return <div className={css.legal}>
    <div className={css.hero}>
      <div className={'container '+css.intro}>
        <div>
          {c.badge && <div className={css.label}>{c.badge}</div>}
          <BlockHeading block="legal" content={c} context={context} fallback="h1" className={css.title}>
            {c.heading} {c.headingHighlight && <span>{c.headingHighlight}</span>}
          </BlockHeading>
          {c.description && <p>{c.description}</p>}
          <div className={css.tools}>
            {c.lastUpdated && <span><CalendarDays size={16}/>{c.updatedLabel} {c.lastUpdated}</span>}
            {c.printLabel && <button type="button" onClick={()=>window.print()}><Printer size={16}/>{c.printLabel}</button>}
            {c.settingsLabel && <a href={OPEN_CONSENT_HASH}><Settings2 size={17}/>{c.settingsLabel}</a>}
          </div>
        </div>
        <DocumentArt kind={c.illustration}/>
      </div>
    </div>
    <div className={'container '+css.layout}>
      <nav ref={nav} className={css.nav} aria-label={c.contentsLabel} data-open={expanded}
        onKeyDown={e=>{if(e.key==="Escape"){if(expanded) toggle.current?.focus(); setExpanded(false); setQuery("");}}}>
        <button type="button" ref={toggle} className={css.toggle} aria-expanded={expanded} onClick={()=>{
          if (!expanded && (nav.current?.getBoundingClientRect().top ?? 0)>90) nav.current?.scrollIntoView({block:"start"});
          setExpanded(!expanded);
        }}>
          <List size={18}/>{c.contentsLabel}<ChevronDown size={17}/>
        </button>
        <div className={css.panel}>
          <div className={css.navTitle}>{c.contentsLabel}<span aria-live="polite">{query ? matches.length+" / " : ""}{items.length}</span></div>
          {c.searchLabel && <div className={css.search}>
            <Search size={16}/><input ref={search} value={query} aria-label={c.searchLabel} placeholder={c.searchLabel}
              onChange={event=>setQuery(event.target.value)}/>
            {query && <button type="button" aria-label={c.clearLabel} onClick={()=>{setQuery("");search.current?.focus();}}><X size={16}/></button>}
          </div>}
          <div className={css.index}>
            {matches.map(({item,i})=><a key={i} href={'#section-'+(i+1)} aria-current={i===active?'location':undefined}
              onClick={()=>{setExpanded(false);setQuery("");}}>{item.title}</a>)}
            {!matches.length && <p role="status">{c.emptyLabel}</p>}
          </div>
        </div>
      </nav>
      <div ref={body} className={css.body}>
        {c.showSummary!==false && c.summaryContent && <aside className={css.summary}>
          {c.summaryTitle && <h2>{c.summaryTitle}</h2>}<p>{c.summaryContent}</p>
        </aside>}
        {items.map((item,i)=>{
          const html = data?.sections?.[i];
          const id = "section-"+(i+1);
          return <article id={id} key={i} tabIndex={-1}>
            <div className={css.sectionTitle}>
              <h2>{item.title}</h2>
              <SectionLink id={id} label={c.copyLabel} copied={c.copiedLabel}/>
            </div>
            <RichText html={html===undefined ? undefined : localizeHtmlLinks(html,context?.locale)} fallback={item.content}/>
          </article>;
        })}
        {c.showFooterLinks!==false && !!c.footerLinks?.length && <div className={css.related}>
          <h2>{c.footerText}</h2>
          {c.footerLinks.map((link,i)=>link.url && <CmssyLink href={link.url} key={i}>{link.text}<ArrowUpRight size={17}/></CmssyLink>)}
        </div>}
      </div>
    </div>
  </div>;
}
