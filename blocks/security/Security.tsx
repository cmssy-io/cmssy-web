"use client";

import { useEffect, useRef, useState } from "react";
import type { BlockProps } from "@cmssy/react";
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink } from "@/components/cmssy-locale";
import type { securityProps } from "./block";
import css from "./security.module.css";

function Shield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement?.parentElement;
    if (!canvas || !hero) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./shield").then(({mount})=>{
      if (!cancelled) dispose = mount(canvas,hero);
    }).catch(()=>{ /* The static shield remains visible. */ });
    return () => { cancelled=true; dispose?.(); };
  },[]);
  return <div className={css.art} aria-hidden="true">
    <canvas ref={ref}/><ShieldCheck strokeWidth={1}/>
  </div>;
}

export default function Security({content:c,context}:BlockProps<typeof securityProps>) {
  const articles = useRef<HTMLDivElement>(null);
  const [active,setActive] = useState(0);
  const sections = c.sections ?? [];
  useEffect(()=>{
    const items = articles.current?.querySelectorAll("article");
    if (!items?.length) return;
    function track() {
      let next = 0;
      items?.forEach((item,i)=>{ if(item.getBoundingClientRect().top < window.innerHeight*.32) next=i; });
      setActive(next);
    }
    track();
    window.addEventListener("scroll",track,{passive:true});
    window.addEventListener("resize",track);
    return ()=>{window.removeEventListener("scroll",track);window.removeEventListener("resize",track);};
  },[sections.length]);
  return <div className={css.security}>
    <section className={css.hero}>
      <div className={'container '+css.intro}>
        <div>
          <div className={css.badge}>{c.badge}</div>
          <BlockHeading block="security" content={c} context={context} fallback="h1" className={css.heading}>{c.heading}</BlockHeading>
          <p>{c.description}</p>
          {c.statusUrl && <CmssyLink href={c.statusUrl} className={css.status}><Activity size={19}/>{c.status}<ArrowUpRight size={17}/></CmssyLink>}
        </div>
        <Shield/>
      </div>
    </section>
    <div className="container">
      <div className={css.metrics}>
        {c.metrics?.map((m,i)=><a key={i} href={'#'+m.anchor}>
          <strong>{m.value}</strong><span>{m.label}</span><ArrowDown size={16}/>
        </a>)}
      </div>
      <div className={css.layout}>
        <nav className={css.nav} aria-label={c.toc}>
          <h2>{c.toc}</h2>
          {sections.map((s,i)=><a href={'#'+s.anchor} key={i} aria-current={active===i?'location':undefined}>{s.title}</a>)}
          <small>{c.updated}</small>
        </nav>
        <div className={css.articles} ref={articles}>
          {sections.map((s,i)=><article id={s.anchor} key={i}>
            <h2><span aria-hidden>{String(i+1).padStart(2,'0')}</span>{s.title}</h2>
            {!!s.steps?.length && <dl>{s.steps.map((step,j)=><div key={j}><dt>{step.time}</dt><dd>{step.detail}</dd></div>)}</dl>}
            {s.content?.split(/\n\s*\n/).map((p,j)=><p key={j}>{p}</p>)}
            {s.url && <CmssyLink href={s.url}>{s.action}<ArrowRight size={17}/></CmssyLink>}
          </article>)}
        </div>
      </div>
      <div className={css.contact}>
        <h2>{c.contact}</h2>
        {c.contactUrl && <CmssyLink href={c.contactUrl}>{c.contactLabel}<ArrowUpRight size={18}/></CmssyLink>}
      </div>
      <nav className={css.related} aria-label={c.related}><span>{c.related}</span>
        {c.links?.map((link,i)=>link.url && <CmssyLink key={i} href={link.url}>{link.text}</CmssyLink>)}
      </nav>
    </div>
  </div>;
}
