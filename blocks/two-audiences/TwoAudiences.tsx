import type { BlockProps } from "@cmssy/react";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { BlockHeading } from "@/components/block-heading";
import { mediaUrl } from "@cmssy/core";
import { AudiencePreview } from "./AudiencePreview";
import type { twoAudiencesProps } from "./block";

export default function TwoAudiences({
  content,
  context,
}: BlockProps<typeof twoAudiencesProps>) {
  const { fig = "", eyebrow = "", heading, description, cards = [] } = content;

  return (
    <section id="product" className="bg-background py-section text-foreground">
      <Container className="[--size-content:90rem]">
        <FigEyebrow fig={fig} label={eyebrow} />
        <div className="mt-4 grid items-end gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-16">
          {heading && (
            <BlockHeading block="two-audiences" content={content} context={context} className="font-heading text-h2 font-semibold text-balance">
              {heading}
            </BlockHeading>
          )}
          {description && <p className="text-lead text-muted-foreground">{description}</p>}
        </div>
        {cards.length > 0 && (
          <AudiencePreview controls={content}
            cards={cards}
            poster={mediaUrl(content.editorPoster) || undefined}
            video={mediaUrl(content.editorVideo) || undefined}
          />
        )}
      </Container>
    </section>
  );
}
