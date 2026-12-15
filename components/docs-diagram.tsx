import { Blocks, Braces, CodeXml, Database, Globe, PanelTop, Workflow } from "lucide-react";
import css from "./docs-diagram.module.css";

const paths = ["/docs/start/how-it-works", "/docs/start/first-block", "/docs/blocks/fields", "/docs/api/mcp"];

export function DocsDiagram({ href }: { href: string }) {
  const pattern = paths.indexOf(href);
  if (pattern === -1) return null;
  return <div className={css.diagram} aria-hidden>
    <svg viewBox="0 0 240 110" fill="none" stroke="currentColor" strokeWidth="1.5">
      {pattern === 0 && <>
        <path className={css.flow} d="M56 55H185"/>
        {[Database, CodeXml, Globe].map((Icon,i) => <g key={i} transform={`translate(${21+78*i} 34)`}>
          <rect width="42" height="42" rx="10" className={i===1 ? css.accent : css.node}/>
          <Icon x={10} y={10} width={22} height={22}/>
        </g>)}
      </>}
      {pattern === 1 && <>
        <rect x="50" y="12" width="140" height="86" rx="8" className={css.node}/>
        <path d="M50 30H190M60 21h3m4 0h3m4 0h3M64 47h38M64 56h45M64 65h31M64 81h23" strokeLinecap="round"/>
        <g className={css.block}><rect x="123" y="39" width="57" height="49" rx="5" className={css.accent}/><Blocks x={139} y={51}/></g>
      </>}
      {pattern === 2 && <>
        <Braces x={36} y={42} width={26} height={26}/>
        <path d="M64 55H80M80 24V86M80 24h19M80 55h19M80 86h19" className={css.flow}/>
        {[24,55,86].map((y,i)=><g key={i} transform={`translate(99 ${y-11})`}>
          <rect width="100" height="22" rx="5" className={i===1?css.accent:css.node}/>
          <path d={`M11 11h5m8 0h${37+i*10}`} strokeLinecap="round"/>
        </g>)}
      </>}
      {pattern === 3 && <>
        <path d="M56 55H80Q90 55 90 45V33Q90 25 100 25H173M80 55Q90 55 90 65V77Q90 85 100 85H173" className={css.flow}/>
        <rect x="31" y="34" width="42" height="42" rx="10" className={css.accent}/><Workflow x={40} y={43}/>
        {[PanelTop,Database].map((Icon,i)=><g key={i} transform={`translate(163 ${6+60*i})`}>
          <rect width="38" height="38" rx="9" className={css.node}/><Icon x={9} y={9} width={20} height={20}/>
        </g>)}
      </>}
    </svg>
  </div>;
}
