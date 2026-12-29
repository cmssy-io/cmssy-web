"use client";

import { canResizeImage } from "@cmssy/next/image-loader";
import { memo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import { mediaAlt, type BlockProps } from "@cmssy/react";
import type { PageItem } from "@cmssy/types";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { CmssyLink } from "@/components/cmssy-locale";
import { CmssyMark } from "@/components/cmssy-mark";
import { formatDate } from "@/lib/utils";
import type { blogPostsProps } from "../block";
import { customMedia, customMediaValue, customText, getLocalizedField, pageSelectorSlug } from "./utils";
import { Artwork } from "./Artwork";
import css from "./journal.module.css";

type Props = Pick<BlockProps<typeof blogPostsProps>, "content" | "context"> & {
  posts: PageItem[];
  loading: boolean;
};

const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ł/g,"l");
const number = (i: number) => String(i).padStart(2, "0");

const Illustration = memo(function Illustration({ slug, palette }: { slug: string; palette: string }) {
  // Keep the print identical across languages, pagination and search results.
  const seed = Array.from(slug).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const twist = 2 + (seed % 40) / 10;
  return (
    <svg aria-hidden="true" className={css.print} viewBox="0 0 320 180" fill="none" stroke="currentColor" strokeWidth="1.8">
      <g transform={`translate(${180 + seed % 58} ${70 + seed % 45}) rotate(${seed % 160})`}>
        {Array.from({ length: 34 }, (_, i) => {
          const rotation = `rotate(${i * twist})`;
          if (palette === "peach") return <ellipse key={i} rx="138" ry={32 + seed % 39} transform={rotation}/>;
          if (palette === "mint") return <path key={i} transform={`translate(0 ${i * 5 - 82})`}
            d={`M-300 0 Q-150 ${-220+i*6},0 0 T300 0`}/>;
          if (palette === "violet") return <circle key={i} cx={i*3-50} r={116-i*2} transform={rotation}/>;
          return <rect key={i} x={i*3-126} y={i*3-126} width={252-i*6} height={252-i*6}
            rx={10 + seed % 23} transform={rotation}/>;
        })}
      </g>
    </svg>
  );
});

export function Journal({ content, context, posts, loading }: Props) {
  const language = context?.locale?.current;
  const touch = useRef<{x: number; y: number} | null>(null);
  const [backward, setBackward] = useState(false);
  const [slide, setSlide] = useState(0);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [page, setPage] = useState(1);
  const topics = (content.topics ?? []).map(t => ({
    title: t.title,
    palette: t.palette,
    slugs: new Set((Array.isArray(t.pages) ? t.pages : [t.pages]).map(pageSelectorSlug)),
  })).filter(t => t.title && posts.some(post => t.slugs.has(post.fullSlug)));
  const articles = posts.map(post => {
    const author = customText(post, "author");
    return {
      post,
      title: (language && (post.displayName?.[language] || post.seoTitle?.[language]))
        || getLocalizedField(post.displayName, language),
      excerpt: getLocalizedField(post.seoDescription, language),
      author: author && !/^[0-9a-f]{24}$/.test(author) ? author : null,
      date: customText(post, "publish_date") ?? post.publishedAt,
      palette: topics.find(t => t.slugs.has(post.fullSlug))?.palette,
      topics: topics.filter(t => t.slugs.has(post.fullSlug)).map(t => t.title),
    };
  });
  const picks = (content.picks ?? []).flatMap(pick => {
    const article = articles.find(a => a.post.fullSlug === pageSelectorSlug(pick.article));
    return article ? [{...article, pick}] : [];
  });
  const current = slide % (picks.length || 1);
  const lead = picks[current];
  function turn(direction: number) {
    setBackward(direction < 0);
    setSlide((current + direction + picks.length) % picks.length);
  }
  const terms = normalize(query.trim()).split(/\s+/);
  const results = articles.filter(article => {
    if (topic && !article.topics.includes(topic)) return false;
    const text = normalize([article.title, article.excerpt, article.author, ...article.topics].join(" "));
    return terms.every(t => text.includes(t));
  });
  const pageSize = Number(content.postsPerPage) || 9;
  const visible = results.slice(0, page * pageSize);
  function select(value: string) {
    setTopic(value);
    setPage(1);
  }
  return (
    <section className={css.journal}>
      <Container>
        <div className={css.mast}>
          <BlockHeading block="blog-posts" context={context} content={content} fallback="h1">{content.heading}</BlockHeading>
          {content.description && <p>{content.description}</p>}
        </div>
        {lead && <div className={css.hero}>
          <div className={css.copy}>
            <div className={css.kicker}>{content.badge}</div>
            <div className={css.stories} aria-live="polite" aria-atomic="true">
              {picks.map(({post,pick,title,excerpt},i) => (
                <div key={post.id} className={css.story} aria-hidden={i !== current} inert={i !== current}>
                  <h2><CmssyLink href={post.fullSlug}>{pick.title || title}</CmssyLink></h2>
                  <p>{pick.summary || excerpt}</p>
                  <CmssyLink className={css.read} href={post.fullSlug}>{content.readLabel}<ArrowUpRight size={19} aria-hidden /></CmssyLink>
                </div>
              ))}
            </div>
            {picks.length > 1 && <div className={css.controls}>
              <button aria-label={content.prevLabel} onClick={() => turn(-1)}><ArrowLeft size={18}/></button>
              <span>{number(current+1)} / {number(picks.length)}</span>
              <button aria-label={content.nextLabel} onClick={() => turn(1)}><ArrowRight size={18}/></button>
            </div>}
          </div>
          <div className={css.stage} data-backward={backward}
            onPointerMove={event => {
              if (event.pointerType !== "mouse") return;
              const stage = event.currentTarget;
              const rect = stage.getBoundingClientRect();
              stage.style.setProperty("--tilt", ((event.clientX - rect.left) / rect.width - .5) * 12 + "deg");
              stage.style.setProperty("--pitch", (.5 - (event.clientY - rect.top) / rect.height) * 10 + "deg");
            }}
            onTouchStart={event => {
              const point = event.touches[0];
              touch.current = event.touches.length === 1 ? {x:point.clientX,y:point.clientY} : null;
            }}
            onTouchCancel={() => {touch.current = null;}}
            onTouchEnd={event => {
              if (!touch.current) return;
              const point = event.changedTouches[0];
              const dx = point.clientX - touch.current.x;
              const dy = point.clientY - touch.current.y;
              touch.current = null;
              if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) turn(dx < 0 ? 1 : -1);
            }}>
            {picks.map(({post,pick},i) => {
              const offset = (i - current + picks.length) % picks.length;
              if (offset > 2) return null;
              return <div key={post.id} className={css.book} aria-hidden="true" data-offset={offset} data-color={pick.palette}>
                <div className={css.front}>
                  <div><CmssyMark className={css.mark}/><span>{pick.topic}</span><b>{number(i+1)}</b></div>
                  <strong>{pick.cover}</strong>
                  <Artwork variant={pick.palette} slug={post.fullSlug}/>
                  <div><span>{content.heading}</span><i/></div>
                </div>
              </div>;
            })}
            <CmssyLink href={lead.post.fullSlug} aria-label={lead.pick.title || lead.title} tabIndex={-1} aria-hidden="true" className={css.coverLink} />
          </div>
        </div>}

        <div className={css.archive}>
          <h2>{content.archiveLabel}<sup> {results.length}</sup></h2>
          {content.showSearch !== false && <label className={css.search}>
            <Search size={18} aria-hidden />
            <input type="search" aria-label={content.searchPlaceholder} placeholder={content.searchPlaceholder}
              value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />
            {query && <button aria-label={content.resetLabel} onClick={() => {setQuery(""); select("");}}><X size={16}/></button>}
          </label>}
        </div>
        {topics.length > 0 && <div className={css.tabs}>
          <button aria-pressed={!topic} onClick={() => select("")}>{content.allLabel}</button>
          {topics.map(t => <button key={t.title} aria-pressed={t.title === topic} onClick={() => select(t.title ?? "")}>{t.title}</button>)}
        </div>}
        <ul key={topic} className={css.list}>
          {visible.map(({post,title,author,date,excerpt,topics,palette}) => {
            const cover = customMedia(post, "cover_image");
            return <li key={post.id}>
              <CmssyLink href={post.fullSlug} className={css.row}>
                <div className={css.thumb} data-color={palette}>
                  {palette ? <>
                    <Illustration slug={post.fullSlug} palette={palette}/>
                    <CmssyMark className={css.mark}/>
                  </> : cover ? <Image fill src={cover} unoptimized={!canResizeImage(cover)} sizes="(max-width: 640px) 100vw, 280px"
                    alt={mediaAlt(customMediaValue(post,"cover_image")) || ""} className="object-cover"/> : <CmssyMark className="w-10" />}
                </div>
                <div>
                  <div className={css.meta}>
                    {topics[0] && <span>{topics[0]}</span>}
                    {date && <time dateTime={date}>{formatDate(date,language)}</time>}
                    {author && <span>{author}</span>}
                  </div>
                  <h3>{title}</h3>
                  <p>{excerpt}</p>
                </div>
                <ArrowUpRight className={css.arrow} size={24} aria-hidden />
              </CmssyLink>
            </li>;
          })}
        </ul>
        {loading && <p role="status">{content.loadingText}</p>}
        {!loading && !results.length && <div className={css.empty} role="status">
          <p>{content.noResultsText}</p>
          <button onClick={() => {setQuery(""); select("");}}>{content.resetLabel}</button>
        </div>}
        {results.length > visible.length && <button className={css.more} onClick={() => setPage(n => n+1)}>{content.moreLabel}<ArrowRight size={17} aria-hidden /></button>}
        {/* Keep older posts reachable without JavaScript or loading more preview cards. */}
        {!topic && !query.trim() && articles.length > pageSize && (
          <details className={css.directory}>
            <summary>{content.archiveLabel?.trim() || content.heading?.trim() || content.moreLabel || "Blog"} ({articles.length})</summary>
            <ul>
              {articles.map(({ post, title }) => (
                <li key={post.id}>
                  <CmssyLink href={post.fullSlug} prefetch={false}>{title || post.fullSlug}</CmssyLink>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Container>
    </section>
  );
}
