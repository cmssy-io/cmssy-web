import { useEffect, useRef } from "react";
import { Bot, Braces, Cloud, Database, Laptop, Monitor, MousePointer2, Sparkles } from "lucide-react";
import css from "./release.module.css";

function Page() {
  return (
    <g className={css.page}>
      <rect x="248" y="35" width="160" height="166" rx="12"/>
      <path d="M248 61H408M260 48h4m6 0h4m6 0h4"/>
      <rect x="262" y="76" width="132" height="58" rx="5"/>
      <path d="m263 128 38-37 33 33 26-21 34 27M264 172h91m-91 11h64"/>
      <path className={css.headline} d="M265 151h113"/>
    </g>
  );
}

export function ReleaseArt({scene,version}: {scene?:string;version?:string}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      node.dataset.play = "true";
      observer.disconnect();
    }, { threshold: .35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={panel} className={css.art} aria-hidden>
      <svg viewBox="0 0 460 240" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {scene === "blocks" ? <>
          <rect x="102" y="24" width="256" height="192" rx="14" className={css.panel}/>
          <path d="M102 54h256m-236-15h4m8 0h4m8 0h4"/>
          <rect x="121" y="70" width="218" height="63" rx="6" className={css.slot}/>
          <rect x="121" y="146" width="103" height="52" rx="6" className={css.panel}/>
          <rect x="236" y="146" width="103" height="52" rx="6" className={css.panel}/>
          <g className={css.drag}>
            <rect x="121" y="70" width="218" height="63" rx="6" className={css.blue}/>
            <path stroke="#082938" strokeWidth="5" d="M137 91h88m-88 16h52"/>
            <MousePointer2 x="295" y="104" size={40} fill="white" stroke="#092638"/>
          </g>
        </> : scene === "remote" ? <>
          <path className={css.route} d="M230 66v52H98v43m132-43h132v43m-132-43v43"/>
          <Cloud x="192" y="7" size={76} className={css.blue}/>
          {[Laptop,Bot,Monitor].map((Icon,i) => <g key={i} className={css.client}>
            <rect x={61+i*132} y="151" width="74" height="64" rx="12" className={css.panel}/>
            <Icon x={79+i*132} y="164" size={38}/>
          </g>)}
        </> : <>
          <Page/>
          <path d="M166 118h82" className={css.route}/>
          {scene === "assistant" ? <>
            <rect x="44" y="65" width="122" height="104" rx="16" className={css.panel}/>
            <Bot x="78" y="90" size={54}/><Sparkles x="136" y="51" size={39} className={css.spark}/>
          </> : scene === "records" ? <>
            <rect x="36" y="41" width="130" height="157" rx="10" className={css.panel}/>
            <Database x="52" y="54" size={24}/>
            <path d="M87 65h58M54 138h91m-91 21h58m-58 20h82"/>
            <rect x="48" y="90" width="105" height="30" rx="4" className={css.slot}/>
            <path className={css.type} d="M59 105h78"/>
          </> : <>
            <Database x="67" y="76" size={84}/>
            <rect x="178" y="94" width="50" height="48" rx="8" fill="#0d2b45" stroke="none"/>
            <Braces x="181" y="96" size={44} className={css.braces}/>
          </>}
        </>}
      </svg>
      <span>{version}</span>
    </div>
  );
}
