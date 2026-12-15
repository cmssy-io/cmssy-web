"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { DocsClip } from "@/components/docs-clip";
import { CmssyLink } from "@/components/cmssy-locale";
import type { featuresProps } from "./block";
import type { Feature } from "./example-copy";
import css from "./features.module.css";

type Playback = BlockProps<typeof featuresProps>["content"]["playback"];

export function FeatureTour({ items, playback }: { items: Feature[]; playback?: Playback }) {
  const [selected, select] = useState(0);
  const id = useId();
  const index = items[selected] ? selected : 0;
  const item = items[index];
  if (!item) return null;
  const photo = mediaUrl(item.recording?.poster);
  const video = mediaUrl(item.recording?.video);
  return (
    <div className={css.tour}>
      <div className={css.chapters}>
        {items.map((entry, i) => (
          <button key={i} type="button" onClick={() => select(i)} aria-pressed={i === index} aria-controls={id}>
            <small>{String(i + 1).padStart(2, "0")}</small>
            <strong>{entry.title}</strong>
            <ChevronRight size={20} aria-hidden/>
            {index === i && <span>{entry.description}</span>}
          </button>
        ))}
      </div>
      <figure id={id} className={css.screen} aria-label={item.title}>
        {video ? <DocsClip key={video} mp4={video} poster={photo || undefined} label={item.title}
          fullscreenLabel={playback?.fullscreen} exitLabel={playback?.exit}
          playLabel={playback?.play ?? ""} pauseLabel={playback?.pause ?? ""}
          className="aspect-[3/2] w-full object-contain"/> :
          photo && <Image key={photo} src={photo} alt={item.title} fill unoptimized className="object-contain"/>}
      </figure>
    </div>
  );
}

export function Directory({ items }: { items: Feature[] }) {
  return (
    <ul className={css.directory}>
      {items.map((item, i) => {
        const card = <><strong>{item.title}{item.link && <ArrowUpRight size={19}/>}</strong><p>{item.description}</p></>;
        return <li key={i}>{item.link ? <CmssyLink href={item.link}>{card}</CmssyLink> : card}</li>;
      })}
    </ul>
  );
}
