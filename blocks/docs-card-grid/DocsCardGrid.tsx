import type { BlockProps } from "@cmssy/react";
import { pageTitleTag } from "@/lib/page-title";
import { DocsCard, DocsCardBand, cardGridCols } from "@/components/docs-card";
import { footerForUrl } from "@/lib/docs-ui";
import type { docsCardGridProps } from "./block";
import { withStyle } from "@/lib/block-style";

export default function DocsCardGrid({
  content: rawContent,
  style,
  context,
}: BlockProps<typeof docsCardGridProps>) {
  const content = withStyle(rawContent, style);
  const {
    fig,
    eyebrow,
    heading,
    description,
    columns = "3",
    band = "paper",
    cards = [],
  } = content;

  return (
    <DocsCardBand
      band={band}
      headingAs={pageTitleTag("docs-card-grid", rawContent, context?.app, "h2")}
      fig={fig}
      eyebrow={eyebrow}
      heading={heading}
      description={description}
    >
      <div className={`grid gap-3 ${cardGridCols(columns)}`}>
        {cards.map((card, index) => (
          <DocsCard
            key={index}
            href={card.url}
            icon={card.icon}
            title={card.title}
            headingAs={heading ? "h3" : "h2"}
            description={card.description}
            footer={footerForUrl(card.url)}
            dark={band === "ink"}
          />
        ))}
      </div>
    </DocsCardBand>
  );
}
