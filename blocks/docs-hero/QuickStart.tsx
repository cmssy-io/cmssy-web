"use client";
import { useId, useState, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Terminal, Sparkles } from "lucide-react";
import { CmssyLink } from "@/components/cmssy-locale";
import { useSyncedTab } from "@/lib/use-synced-tab";
import type { QuickstartTab } from "@/lib/docs-quickstart";
import css from "./start.module.css";

export function FrameworkLink({href, title, children}: {href:string; title:string; children:ReactNode}) {
  const {choose} = useSyncedTab("framework");
  const installation = href === "/docs/start/installation";
  return <CmssyLink href={installation ? href + "#framework" : href}
    onClick={() => { if (installation) choose(title); }}>{children}</CmssyLink>;
}

export function QuickStart({paths, html, prompt, promptLabel}: {
  paths: QuickstartTab[]; html?: string[]; prompt?: ReactNode; promptLabel?: string;
}) {
  const [selected, setSelected] = useState(0);
  const id = useId();
  return <div className={css.start}>
    {paths.map((path,i) => {
      const open = selected === i || (selected >= paths.length && i === 0);
      const panel = id + "-" + i;
      const [note, ...stages] = path.note.split(/\r?\n/).filter(Boolean);
      const command = path.commands[path.runners[0] ?? ""];
      return <div key={path.label || i} className={css.choice}>
        <h2><button type="button" aria-expanded={open} aria-controls={panel}
          onClick={() => setSelected(open ? -1 : i)}>
          <span aria-hidden>{String(i+1).padStart(2,"0")}</span>
          {path.label || <Terminal size={20}/>}<ChevronDown size={18} aria-hidden/>
        </button></h2>
        <div id={panel} hidden={!open} className={css.panel}>
          {html?.[i] ? <div dangerouslySetInnerHTML={{__html:html[i]}}/> : <pre>{command}</pre>}
          {stages.length > 0 && (
            <ol className={css.stages}>
              {stages.map((stage, index) => (
                <li key={index} style={{animationDelay: (1.15 + index * .42) + "s"}}>
                  <span aria-hidden>✓</span>{stage}
                </li>
              ))}
            </ol>
          )}
          {note && <p>{note}</p>}
          {path.noteUrl && path.noteLabel && <CmssyLink href={path.noteUrl}>
            {path.noteLabel}<ArrowRight size={16} aria-hidden/>
          </CmssyLink>}
        </div>
      </div>;
    })}
    {prompt && (promptLabel ? <details className={css.prompt}>
      <summary><Sparkles size={18} aria-hidden/>{promptLabel}<ChevronDown size={18} aria-hidden/></summary>
      {prompt}
    </details> : prompt)}
  </div>;
}
