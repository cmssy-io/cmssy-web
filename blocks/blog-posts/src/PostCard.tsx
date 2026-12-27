import { canResizeImage } from "@cmssy/next/image-loader";
import Image from "next/image";
import { mediaAlt } from "@cmssy/react";
import type { PageItem } from "@cmssy/types";
import { CmssyLink } from "@/components/cmssy-locale";
import { formatDate } from "@/lib/utils";
import {
  customMedia,
  customMediaValue,
  customText,
  getLocalizedField,
} from "./utils";

export function PlaceholderCard() {
  return (
    <div className="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="aspect-video bg-muted" />
      <div className="p-5 flex flex-col gap-3">
        <div className="h-5 w-4/5 bg-muted rounded" />
        <div className="h-10 w-full bg-muted/60 rounded" />
        <div className="h-3 w-2/5 bg-muted/40 rounded mt-auto" />
      </div>
    </div>
  );
}

export function PostCard({
  item,
  language,
  layout,
}: {
  item: PageItem;
  language: string | undefined;
  layout: string;
}) {
  const title = getLocalizedField(item.displayName, language);
  const excerpt = getLocalizedField(item.seoDescription, language);
  const coverImage = customMedia(item, "cover_image");
  const coverAlt = mediaAlt(customMediaValue(item, "cover_image")) || title;
  const rawAuthor = customText(item, "author");
  const author =
    rawAuthor && !/^[0-9a-f]{24}$/.test(rawAuthor) ? rawAuthor : null;
  const category = customText(item, "category");
  const publishDate = customText(item, "publish_date") ?? item.publishedAt;

  const isList = layout === "list";

  return (
    <CmssyLink
      href={item.fullSlug}
      className={`group flex ${isList ? "flex-row" : "flex-col"} overflow-hidden rounded-2xl border border-border bg-card text-inherit no-underline transition-colors hover:border-foreground/25`}
    >
      {coverImage ? (
        <div
          className={`relative overflow-hidden ${isList ? "w-64 min-h-40 shrink-0" : "aspect-video"}`}
        >
          <Image
            src={coverImage}
            unoptimized={!canResizeImage(coverImage)}
            alt={coverAlt}
            fill
            sizes={
              isList
                ? "256px"
                : "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            }
            className="object-cover"
          />
        </div>
      ) : (
        <div
          className={`bg-muted ${isList ? "w-64 min-h-40 shrink-0" : "aspect-video"}`}
        />
      )}
      <div className="p-5 flex flex-col gap-2 flex-1">
        {category && (
          <span className="font-mono text-caption text-muted-foreground">
            {category}
          </span>
        )}
        <h3 className="font-heading text-lg leading-snug font-semibold">
          {title}
        </h3>
        {excerpt && (
          <p className="text-sm text-muted-foreground line-clamp-3">
            {excerpt}
          </p>
        )}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-auto pt-2">
          {publishDate && (
            <time dateTime={publishDate}>
              {formatDate(publishDate, language)}
            </time>
          )}
          {author && <span className="font-medium">{author}</span>}
        </div>
      </div>
    </CmssyLink>
  );
}
