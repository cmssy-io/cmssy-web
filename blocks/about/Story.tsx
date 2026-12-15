"use client";

import { useState } from "react";
import { ArrowDown, ArrowUpRight, RotateCcw, Scan, Shapes } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import { BlockHeading } from "@/components/block-heading";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { CmssyLink } from "@/components/cmssy-locale";
import { mediaUrl } from "@cmssy/core";
import { DocsClip } from "@/components/docs-clip";
import { CmssyMark } from "@/components/cmssy-mark";
import { ReleaseArt } from "./ReleaseArt";
import type { aboutProps } from "./block";
import css from "./story.module.css";

type Props = Pick<BlockProps<typeof aboutProps>, "content" | "context">;
type Content = Props["content"];

function Mark({ labels }: { labels: NonNullable<Content["story"]> }) {
  const [outline, setOutline] = useState(false);
  const [run, setRun] = useState(0);
  return (
    <div className={css.art} data-outline={outline}>
      <svg key={run} viewBox="-200 -110 980 930" aria-hidden="true">
        <g className={css.guides}>
          {[-60,0,117,243,360,420,520,580,640].map(x =>
            <path key={x} d={`M${x} -96V806`}/>)}
          {[0,160,190,307,350,467,593,710].map(y =>
            <path key={y} d={`M-156 ${y}H736`}/>)}
          <circle cx="260" cy="450" r="368" strokeDasharray="9 9"/>
          <circle cx="260" cy="450" r="260"/>
          <circle cx="500" cy="80" r="113"/>
          <path d="M-50 760L684 26M-140 50L600 790" strokeDasharray="7 12"/>
        </g>
        <g className={css.pieces}>
          <path pathLength="1" d="M0 593V307a117 117 0 0 1 117-117h126a117 117 0 0 1 117 117v43h43a117 117 0 0 1 117 117v126a117 117 0 0 1-117 117H117A117 117 0 0 1 0 593Z"/>
          <rect pathLength="1" x="420" width="160" height="160" rx="36"/>
        </g>
        <g className={css.construction}>
          <rect x="0" y="190" width="360" height="520" rx="117"/>
          <rect x="0" y="350" width="520" height="360" rx="117"/>
          {[[117,307],[243,307],[117,593],[403,593],[403,467]].map(([x,y]) =>
            <g key={x + "-" + y}>
              <circle cx={x} cy={y} r={117}/>
              <path d={`M${x-12} ${y}h24M${x} ${y-12}v24`}/>
            </g>)}
        </g>
        <g className={css.nodes}>
          {[[0,307],[117,190],[360,350],[520,593],[117,710],[420,80],[580,80]].map(([x,y]) =>
            <rect key={x + "-" + y} x={x-7} y={y-7} width="14" height="14"/>)}
        </g>
      </svg>
      <div className={css.controls}>
        <button type="button" aria-pressed={!outline} onClick={() => setOutline(false)}><Shapes/>{labels.mark}</button>
        <button type="button" aria-pressed={outline} onClick={() => setOutline(true)}><Scan/>{labels.drawing}</button>
        <button type="button" title={labels.replay} aria-label={labels.replay} onClick={() => {setOutline(false); setRun(run + 1);}}><RotateCcw/></button>
      </div>
    </div>
  );
}

function Title({ content, context }: Props) {
  return (
    <BlockHeading block="about" content={content} context={context}
      fallback={content.presentation === "Story" ? "h1" : "h2"} className={css.title}>
      {content.heading} {content.headingHighlight && <span>{content.headingHighlight}</span>}
    </BlockHeading>
  );
}

export function Story(props: Props) {
  const { badgeText, subtitle, missionHeading, missionText, story } = props.content;
  return (
    <section className={css.intro}>
      <Container className={css.hero}>
        <div>
          <div className={css.label}>{badgeText}</div>
          <Title {...props}/>
          <p>{subtitle}</p>
          {story?.url && <CmssyLink href={story.url} className={css.action}>{story.action}<ArrowDown size={18}/></CmssyLink>}
        </div>
        {story && <Mark labels={story}/>}
      </Container>
      <Container>
        <div className={css.note}>
          <h2>{missionHeading}</h2>
          <p>{missionText}</p>
        </div>
      </Container>
    </section>
  );
}

export function History(props: Props) {
  const { fig, badgeText, history } = props.content;
  const items = history?.releases ?? [];
  const [current, select] = useState(0);
  const index = items[current] ? current : 0;
  const item = items[index];
  if (!item) return null;
  return (
    <section className={css.history} id={history?.anchor}>
      <Container>
        <FigEyebrow dark fig={fig ?? ""} label={badgeText ?? ""}/>
        <div className={css.top}>
          <Title {...props}/>
          {history?.url && <CmssyLink href={history.url} className={css.action}>{history.action}<ArrowUpRight size={18}/></CmssyLink>}
        </div>
        <div className={css.track}>
          {items.map((entry,i) => (
            <button type="button" key={i} aria-pressed={i===index} onClick={() => select(i)}>
              <span>{entry.date}</span><i/>{entry.version}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <div key={index} className={css.release}>
            <ReleaseArt scene={item.scene} version={item.version}/>
            <div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <code>{item.detail}</code>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function Principles(props: Props) {
  const { fig, badgeText, values, subtitle, team } = props.content;
  const video = mediaUrl(team?.video);
  return (
    <section className={css.values}>
      <Container>
        <div className={css.team}>
          <div>
            <FigEyebrow fig={fig ?? ""} label={badgeText ?? ""}/>
            <Title {...props}/>
            <p>{subtitle}</p>
            {team?.signature && <div className={css.signature}>
              <CmssyMark className={css.mark}/>{team.signature}
            </div>}
          </div>
          {video && team && <figure className={css.movie}>
            <DocsClip mp4={video} poster={mediaUrl(team.poster) || undefined}
              label={team.caption ?? ""} playLabel={team.play ?? ""} pauseLabel={team.pause ?? ""}
              fullscreenLabel={team.fullscreen} exitLabel={team.exit}
              className="w-full object-contain"/>
            <figcaption>{team.caption}</figcaption>
          </figure>}
        </div>
        <div className={css.links}>
          {values?.map((value, i) => value.link && (
            <CmssyLink key={i} href={value.link}>{value.title}<ArrowUpRight size={20}/></CmssyLink>
          ))}
        </div>
      </Container>
    </section>
  );
}
