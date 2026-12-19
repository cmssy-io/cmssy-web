import { useId, useRef, useState } from "react";
import { useInView } from "motion/react";
import { ArrowLeftRight, ArrowRight, Database, Globe, Images, RotateCcw, Server } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import type { securityProps } from "./block";
import css from "./diagrams.module.css";

type Content = BlockProps<typeof securityProps>["content"];
type Topic = NonNullable<Content["sections"]>[number];

function Operation({ kind }: { kind?: string }) {
  const id = useId();
  const paint = (name:string) => "url(#"+id+name+")";
  return <svg viewBox="0 0 124 90" className={css.operation} aria-hidden="true">
    <defs>
      <linearGradient id={id+"side"}>
        <stop stopColor="#0061bd"/><stop offset=".45" stopColor="#00b7fc"/><stop offset="1" stopColor="#00529e"/>
      </linearGradient>
      <linearGradient id={id+"top"} x2=".8" y2="1">
        <stop stopColor="#a4f5ff"/><stop offset="1" stopColor="#00aceb"/>
      </linearGradient>
      <linearGradient id={id+"face"} x2=".35" y2="1">
        <stop stopColor="#fafcff"/><stop offset="1" stopColor="#a2c2e8"/>
      </linearGradient>
      <radialGradient id={id+"shade"}>
        <stop stopColor="#007ece" stopOpacity=".38"/><stop offset="1" stopColor="#007ece" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="62" cy="79" rx="50" ry="9" fill={paint("shade")}/>
    {kind==="vault" ? <>
      <rect x="28" y="12" width="70" height="62" rx="11" fill={paint("side")}/>
      <rect x="25" y="12" width="63" height="62" rx="10" fill={paint("face")}/>
      <rect x="31" y="18" width="51" height="50" rx="7" fill="#144275"/>
      <rect x="32" y="20" width="49" height="48" rx="6" fill={paint("top")}/>
      <g className={css.dial}>
        <circle cx="56" cy="44" r="15" fill="#0961ab" stroke="#fff" strokeWidth="2"/>
        <path d="M56 33v22M45 44h22" stroke="white" strokeWidth="4" strokeLinecap="round"/>
        <circle cx="56" cy="44" r="5" fill={paint("face")}/>
      </g>
    </> : <>
      {[0,1,2].map(n=><g key={n} transform={'translate(0 '+(37-n*18)+')'}>
        <g className={n===2?css.lid:undefined}>
          <path d="M28 18v13a34 10 0 0 0 68 0V18Z" fill={paint("side")}/>
          <ellipse cx="62" cy="18" rx="34" ry="10" fill={paint("top")} stroke="#98efff"/>
          <circle cx="41" cy="32" r="2" fill="white"/>
        </g>
      </g>)}
      {kind==="restore" && <g className={css.check}>
        <circle cx="89" cy="59" r="18" fill="#0058b0" stroke="#c5edff" strokeWidth="2"/>
        <path d="m80 59 6 6 12-13" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      </g>}
    </>}
  </svg>;
}

export function Diagrams({ routes, steps, replay }: Pick<Topic,"routes"|"steps"> & Pick<Content,"replay">) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, {once:true, amount:.25});
  const [run, setRun] = useState(0);
  if (!routes?.length && !steps?.length) return null;
  return <div ref={ref} className={css.diagram}>
    <div key={run} className={visible ? css.running : undefined}>
      {routes?.map((row,i)=>{
        const media = row.kind==="media";
        const Source = media ? Images : Server;
        const Target = media ? Globe : Database;
        const Arrow = media ? ArrowRight : ArrowLeftRight;
        return <div key={i} className={css.route}>
          <div><Source aria-hidden/><strong>{row.source}</strong><span>{row.from}</span></div>
          <div className={css.channel}><span>{row.channel}</span><i aria-hidden/><Arrow aria-hidden size={18}/></div>
          <div><Target aria-hidden/><strong>{row.target}</strong><span>{row.to}</span></div>
        </div>;
      })}
      {!!steps?.length && <ul className={css.steps}>
        {steps.map((step,i)=><li key={i}>
          <Operation kind={step.kind}/>
          <div><span>{step.time}</span><strong>{step.title}</strong>{step.detail}</div>
        </li>)}
      </ul>}
    </div>
    {replay && <button type="button" onClick={()=>setRun(r=>r+1)}><RotateCcw aria-hidden size={14}/>{replay}</button>}
  </div>;
}
