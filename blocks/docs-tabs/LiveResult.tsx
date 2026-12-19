"use client";

import { useEffect, useState } from "react";
import { Check, PencilLine } from "lucide-react";
import { CoverImage } from "@/components/cover-image";
import type { BlockProps } from "@cmssy/react";
import { mediaUrl } from "@cmssy/core";
import type { docsTabsProps } from "./block";
import css from "./showcase.module.css";

type Content = BlockProps<typeof docsTabsProps>["content"];

export function LiveResult({ preview, mode }: {
  preview: NonNullable<Content["preview"]>;
  mode?: NonNullable<Content["tabs"]>[number]["result"];
}) {
  const [cover, setCover] = useState<{title: string; src: string}>();
  const [edit, setEdit] = useState<string>();
  useEffect(() => {
    const receive = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      setCover(detail);
      setEdit(undefined);
    };
    document.addEventListener("cmssy:cover", receive);
    document.dispatchEvent(new Event("cmssy:request-cover"));
    return () => document.removeEventListener("cmssy:cover", receive);
  }, []);

  const title = edit ?? cover?.title ?? preview.initial ?? "";
  const src = cover?.src || mediaUrl(preview.image);
  const json = JSON.stringify({ publishedBlocks: [{ type: "cover", content: { title } }] }, null, 2);
  return (
    <div className={css.result}>
      <div className={css.caption}><span/>{preview.label}</div>
      <label>
        <PencilLine size={16}/>{preview.field}
        <input value={title} maxLength={18} onChange={event => setEdit(event.target.value)} />
      </label>
      <div className={css.stage} key={mode}>
        {mode === "json" ? <pre>{json}</pre> :
          mode === "diff" ? (
            <div className={css.diff}>
              <span><Check size={16}/>{preview.draft}</span>
              <code>- title: {JSON.stringify(preview.previous)}</code>
              <code>+ title: {JSON.stringify(title)}</code>
            </div>
          ) : (
            <div className={css.page}>
              {src && <CoverImage src={src} />}
              <strong>{title}</strong>
              {mode === "field" && <code>content.title</code>}
            </div>
          )}
      </div>
    </div>
  );
}
