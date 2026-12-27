"use client";

import { canResizeImage } from "@cmssy/next/image-loader";
import { useState } from "react";
import Image from "next/image";
import { CoverImage } from "@/components/cover-image";
import type { BlockProps } from "@cmssy/react";
import { mediaUrl } from "@cmssy/core";
import { ArrowDown, ArrowUp, Crop, Layers, Monitor, RotateCcw, Smartphone, Type } from "lucide-react";
import type { featuresProps } from "./block";
import type { Feature } from "./example-copy";
import css from "./magazine.module.css";

type Lab = NonNullable<BlockProps<typeof featuresProps>["content"]["lab"]>;

export function MagazineLab({ lab, articles }: { lab: Lab; articles: Feature[] }) {
  const [phone, setPhone] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [crop, setCrop] = useState(55);
  const [sequence, setSequence] = useState<number[]>([]);
  const order = sequence.length === articles.length ? sequence : articles.map((_, i) => i);
  const title = draft ?? lab.headline ?? "";
  const cover = mediaUrl(lab.cover);
  const move = (index: number, offset: number) => {
    const next = [...order];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    setSequence(next);
  };
  return (
    <div className={css.lab}>
      <div className={css.stage}>
        <div className={css.tools}>
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor/>{lab.desktop}</button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone/>{lab.phone}</button>
          <button type="button" aria-label={lab.reset} title={lab.reset} onClick={() => {
            setDraft(undefined); setCrop(55); setSequence([]); setPhone(false);
          }}><RotateCcw/></button>
        </div>
        <div className={css.canvas}>
          <div className={css.sheet} data-phone={phone}>
            <div className={css.mast}><b>{lab.brand}</b>{lab.issue}</div>
            <div className={css.cover}>
              {cover && (
                <div className={css.pan} style={{ top: -crop * .25 + "%" }}>
                  <CoverImage src={cover} style={{ objectPosition: "50% " + crop + "%" }} />
                </div>
              )}
              <strong>{title}</strong>
            </div>
            <div className={css.stories} aria-live="polite">
              {order.map(i => {
                const item = articles[i];
                const src = mediaUrl(item.thumbnail);
                return <div key={i} className={css.story}>
                  {src && <Image width={92} height={72} src={src} unoptimized={!canResizeImage(src)} sizes="(max-width: 600px) 26vw, 92px" alt=""/>}
                  <div><small>{item.description}</small><b>{item.title}</b></div>
                </div>;
              })}
            </div>
          </div>
        </div>
      </div>
      <div className={css.inspector}>
        <label><span><Type/>{lab.edit}</span>
          <input type="text" maxLength={24} value={title} onChange={event => setDraft(event.target.value)} />
        </label>
        <label><span><Crop/>{lab.crop}<output aria-hidden>{crop}%</output></span>
          <input type="range" min="0" max="100" value={crop} onChange={event => setCrop(Number(event.target.value))}/>
        </label>
        <div><span><Layers/>{lab.order}</span>
          <ol>
            {order.map((i, index) => (
              <li key={i}>
                <small>{String(index + 1).padStart(2, "0")}</small>{articles[i].title}
                <button type="button" aria-label={lab.up + " · " + articles[i].title}
                  disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp/></button>
                <button type="button" aria-label={lab.down + " · " + articles[i].title}
                  disabled={index === order.length - 1} onClick={() => move(index, 1)}><ArrowDown/></button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
