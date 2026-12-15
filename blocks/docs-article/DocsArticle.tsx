import guide from "./guide.module.css";
import { CmssyLink } from "@/components/cmssy-locale";
import { CodeBlockCopy } from "@/components/code-block-copy";
import type { Reading } from "@/lib/blog-reading";
import { Book } from "@/blocks/blog-post-hero/Book";
import { splitByline } from "@/lib/split-byline";
import { ReadingNav } from "./ReadingNav";
import css from "./reading.module.css";
import { ArrowRight, Calendar } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "../../components/container";
import { extractTocItems } from "@/lib/toc";
import { localizeHtmlLinks } from "@/lib/localize-html-links";
import { formatDate } from "@/lib/utils";
import type { docsArticleProps, DocsArticleData } from "./block";
import { TocSidebar } from "./TocSidebar";

const MIN_TOC_ITEMS = 3;

export default function DocsArticle({
  content,
  context,
  data,
}: BlockProps<typeof docsArticleProps, DocsArticleData>) {
  const lang = context?.locale.current;
  // A field on the page, handed over by the route (context.app), not content
  // an editor retypes inside this block.
  const lastUpdated =
    typeof context?.app?.lastUpdated === "string"
      ? context.app.lastUpdated
      : "";
  const {
    title,
    description,
    content: articleContent = "",
    showToc = true,
    tocTitle,
  } = content;

  const extracted = data?.html
    ? { html: data.html, items: data.toc ?? [] }
    : showToc
      ? extractTocItems(articleContent)
      : { html: articleContent, items: [] };
  // Internal links in the body follow the reader's language (/pl/pricing).
  const rendered = {
    ...extracted,
    html: localizeHtmlLinks(extracted.html, context?.locale),
  };

  const reading = context?.app?.reading as Reading | undefined;
  if (reading) {
    const { ui, next } = reading;
    const { body, verification } = splitByline(rendered.html, reading.author);
    const items = showToc && rendered.items.length >= MIN_TOC_ITEMS ? rendered.items : [];
    const labels = {
      "--cb-copy": JSON.stringify(ui.copyCode),
      "--cb-copied": JSON.stringify(ui.copied),
    } as React.CSSProperties;
    return (
      <Container className={css.wrap}>
        <div className={css.layout}>
          <ReadingNav items={items} title={tocTitle}/>
          <article className={css.article} style={labels}>
            {title && title.trim() !== reading.title?.trim() && <h2>{title}</h2>}
            {description && description.trim() !== reading.excerpt?.trim() && <p>{description}</p>}
            {verification && <p className={css.verified}>{verification}</p>}
            <div className={`prose ${css.body}`} dangerouslySetInnerHTML={{ __html: body }}/>
            <CodeBlockCopy label={ui.copyCode} copiedLabel={ui.copied} manualLabel={ui.copyManual}/>
            {next && <CmssyLink className={css.next} href={next.slug}>
              <Book slug={next.slug} label={reading.journalTitle} cover={next.cover} palette={next.palette} miniature/>
              <div>{next.label && <span>{next.label}</span>}<strong>{next.title}</strong></div>
              <ArrowRight aria-hidden/>
            </CmssyLink>}
          </article>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-6 flex gap-8 lg:py-8">
      {/* Main Content */}
      <article className="min-w-0 max-w-3xl flex-1">
        {/* Header */}
        <header className="mb-8">
          {/* The page's h1 when no block above it has a title, else an h2
              (lib/page-title.ts); the editor keeps the h1. */}
          <BlockHeading
            block="docs-article"
            content={content}
            context={context}
            fallback="h1"
            className="docs-title mb-4"
          >
            {title}
          </BlockHeading>
          {description && (
            <p className="docs-lead mb-4">{description}</p>
          )}
        </header>

        {showToc && tocTitle && rendered.items.length >= MIN_TOC_ITEMS && (
          <details className="mb-8 rounded-xl border px-4 xl:hidden">
            <summary className="cursor-pointer py-3 text-sm font-semibold">{tocTitle}</summary>
            <nav aria-label={tocTitle} className="pb-3">
              {rendered.items.map(item => (
                <a key={item.id} href={`#${item.id}`} className="block border-l px-3 py-2 text-sm text-muted-foreground hover:text-primary">{item.text}</a>
              ))}
            </nav>
          </details>
        )}
        {/* Content */}
        <div
          className={`${guide.body} prose docs-prose max-w-none [overflow-wrap:anywhere] [&_pre]:[overflow-wrap:normal] [&_th]:min-w-32 [&_td]:min-w-32 [&_th]:bg-muted [&_th]:p-3 [&_td]:p-3 [&_.docs-table]:border
            prose-headings:scroll-mt-[calc(var(--site-chrome,4rem)+var(--docs-area-tabs,0px)+1rem)]
            prose-headings:font-heading
            prose-h2:font-semibold prose-h2:mt-12 prose-h2:mb-4
            prose-h3:font-semibold prose-h3:mt-8 prose-h3:mb-3
            prose-a:text-primary prose-a:no-underline prose-a:hover:underline
            prose-li:marker:text-primary
            [&_.docs-table]:overflow-x-auto [&_.docs-table]:rounded-md [&_.docs-table>table]:my-0 [&_.docs-table]:my-6
          `}
          dangerouslySetInnerHTML={{ __html: rendered.html }}
        />

        {lastUpdated && (
          <footer className="mt-12 flex items-center gap-2 border-t pt-6 text-sm text-muted-foreground">
            <Calendar className="size-4" />
            <time dateTime={lastUpdated}>{formatDate(lastUpdated, lang)}</time>
          </footer>
        )}
      </article>

      {/* Table of Contents — client component for scroll tracking */}
      {showToc && rendered.items.length >= MIN_TOC_ITEMS && (
        <TocSidebar items={rendered.items} title={tocTitle} />
      )}
    </Container>
  );
}
