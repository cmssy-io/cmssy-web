import { canResizeImage } from "@cmssy/next/image-loader";
import Image from "next/image";
import { ArrowLeft, Clock } from "lucide-react";
import { CmssyLink } from "@/components/cmssy-locale";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "../../components/container";
import { formatDate } from "@/lib/utils";
import { siteUrl } from "@/lib/site-url";
import { JsonLd } from "@/components/json-ld";
import { Book } from "./Book";
import type { Reading } from "@/lib/blog-reading";
import css from "./post.module.css";
import type { blogPostHeroProps } from "./block";

export default function BlogPostHero({
  content,
  context,
}: BlockProps<typeof blogPostHeroProps>) {
  const reading = context?.app?.reading as Reading | undefined;
  const lang = context?.locale.current;
  const {
    coverImage,
    title,
    excerpt,
    category,
    author,
    authorAvatar,
    date,
    readingTime,
    breadcrumbLabel,
    breadcrumbUrl,
  } = content;
  const coverImageUrl = mediaUrl(coverImage);
  // When the page last changed, handed over by the route (context.app); a post
  // never edited since it went out was last modified when it was published.
  const updatedAt =
    typeof context?.app?.updatedAt === "string" ? context.app.updatedAt : "";
  const dateModified = updatedAt || date;
  const authorAvatarUrl = mediaUrl(authorAvatar);

  return (
    <section className="blog-post-hero relative overflow-hidden">
      {title ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: title,
            ...(excerpt ? { description: excerpt } : {}),
            ...(coverImageUrl ? { image: [coverImageUrl] } : {}),
            ...(author
              ? {
                  author: {
                    // "Cmssy Team" is the company, not a person.
                    "@type": /team$/i.test(author.trim()) ? "Organization" : "Person",
                    name: author,
                  },
                }
              : {}),
            publisher: {
              "@type": "Organization",
              name: "cmssy",
              // siteUrl() is "" when NEXT_PUBLIC_SITE_URL is unset; an empty
              // URL is invalid Schema.org, so leave it out.
              ...(siteUrl() ? { url: siteUrl() } : {}),
            },
            ...(date ? { datePublished: date } : {}),
            ...(dateModified ? { dateModified } : {}),
          }}
        />
      ) : null}
      {title && breadcrumbLabel && breadcrumbUrl ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: breadcrumbLabel,
                item: breadcrumbUrl.startsWith("/")
                  ? `${siteUrl()}${breadcrumbUrl}`
                  : breadcrumbUrl,
              },
              { "@type": "ListItem", position: 2, name: title },
            ],
          }}
        />
      ) : null}
      <Container className={css.hero}>
        <div className={css.intro}>
          <div className={css.trail}>
            {breadcrumbLabel && breadcrumbUrl && (
              <CmssyLink href={breadcrumbUrl}><ArrowLeft size={17} aria-hidden />{breadcrumbLabel}</CmssyLink>
            )}
            {category && <span>{category}</span>}
          </div>
          {title && <BlockHeading block="blog-post-hero" content={content} context={context}
            fallback="h1" className={css.title}>{title}</BlockHeading>}
          {excerpt && <p className={css.excerpt}>{excerpt}</p>}
          <div className={css.meta}>
            {author && <span>
              {authorAvatarUrl ? <Image src={authorAvatarUrl} unoptimized={!canResizeImage(authorAvatarUrl)} alt="" width={36} height={36}/> :
                <b aria-hidden>{author.trim().split(/\s+/).slice(0,2).map(word => word[0]).join("").toUpperCase()}</b>}
              {author}
            </span>}
            {date && <time dateTime={date}>{formatDate(date, lang)}</time>}
            {readingTime && <span><Clock size={15} aria-hidden/>{readingTime} {content.readingTimeLabel}</span>}
          </div>
        </div>
        <Book slug={reading?.slug} label={reading?.journalTitle || breadcrumbLabel}
          cover={reading?.cover || category} palette={reading?.palette}/>
      </Container>
    </section>
  );
}
