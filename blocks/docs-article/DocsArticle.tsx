import { Calendar } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { Container } from "../../components/container";
import { extractTocItems } from "@/lib/toc";
import { localizeHtmlLinks } from "@/lib/localize-html-links";
import { formatDate } from "@/lib/utils";
import type { docsArticleProps, DocsArticleData } from "./block";
import { TocSidebar } from "./TocSidebar";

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
  // A hero above this block already rendered the page's h1 (see
  // lib/page-title.ts); the title here then stays a styled paragraph, so the
  // page has one h1 and the outline goes straight from it to the body's h2s,
  // which are what the table of contents lists. Without the route's word (the
  // editor), it stays the h1, as on a docs page whose only title it is.
  const TitleTag = context?.app?.articleTitleIsPageTitle === false ? "p" : "h1";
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

  return (
    <Container className="py-6 flex gap-8 lg:py-12">
      {/* Main Content */}
      <article className="min-w-0 max-w-3xl flex-1">
        {/* Header */}
        <header className="mb-8">
          <TitleTag className="mb-4 font-heading text-h2 font-semibold">
            {title}
          </TitleTag>
          {description && (
            <p className="text-lg text-muted-foreground mb-4">{description}</p>
          )}
          {lastUpdated && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="size-4" />
              {/* The date is localized; a label in front of it would not be. */}
              <span>{formatDate(lastUpdated, lang)}</span>
            </div>
          )}
        </header>

        {/* Content */}
        <div
          className="prose max-w-none
            prose-headings:scroll-mt-[calc(var(--site-chrome,4rem)+var(--docs-area-tabs,0px)+1rem)]
            prose-headings:font-heading
            prose-h2:text-2xl prose-h2:font-semibold prose-h2:mt-12 prose-h2:mb-4
            prose-h3:text-xl prose-h3:font-medium prose-h3:mt-8 prose-h3:mb-3
            prose-p:leading-relaxed prose-p:max-w-[34rem]
            prose-ul:max-w-[34rem] prose-ol:max-w-[34rem] prose-blockquote:max-w-[34rem]
            prose-a:text-primary prose-a:no-underline prose-a:hover:underline
            prose-li:marker:text-primary
            [&_.docs-table]:overflow-x-auto [&_.docs-table]:rounded-md [&_.docs-table>table]:my-0 [&_.docs-table]:my-6
          "
          dangerouslySetInnerHTML={{ __html: rendered.html }}
        />
      </article>

      {/* Table of Contents — client component for scroll tracking */}
      {showToc && rendered.items.length > 0 && (
        <TocSidebar items={rendered.items} title={tocTitle} />
      )}
    </Container>
  );
}
