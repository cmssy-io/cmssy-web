import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { FeatureCard } from "./FeatureCard";
import type { featuresProps } from "./block";
import css from "./features.module.css";

export default function Features({ content, context }: BlockProps<typeof featuresProps>) {
  const { fig = "", eyebrow = "", heading, headingHighlight, description, features = [] } = content;
  const homepage = fig.replace(/^fig\s*/i, "") === "4.0";
  const title = [heading, headingHighlight].filter(Boolean).join(" ");
  // Keep custom CMS copy untouched when upgrading the original homepage.
  const pl = homepage && title === "Wszystko, co CMS powinien umieć - i rzeczy, których większość nie umie";
  const en = homepage && title === "Everything a CMS should do - and things most don’t";
  const intro = pl && description === "Wersje, commerce, uprawnienia, webhooki. W rdzeniu, nie w sklepie z wtyczkami."
    ? "Przywróć wersję strony, zmień zawartość koszyka lub sprawdź, kto może publikować."
    : en && description === "Revisions, commerce, permissions, webhooks. In the core, not in a plugin marketplace."
      ? "Restore a page, update a cart or check who can publish. Try each example below."
      : description;
  return (
    <section id={homepage ? "features" : undefined}
      className="bg-muted py-section text-foreground">
      <Container>
        <FigEyebrow fig={fig} label={eyebrow} />
        <div className="mt-4 grid items-end gap-4 lg:grid-cols-[1.65fr_1fr] lg:gap-16">
          <BlockHeading block="features" content={content} context={context}
            className="font-heading text-h2 font-semibold text-balance">
            {pl ? "Co potrafi Cmssy?" : en ? "What can Cmssy do?" : title}
          </BlockHeading>
          {intro && <p className="text-lead text-muted-foreground">{intro}</p>}
        </div>
        <ul className={css.grid}>
          {features.map((feature, i) => (
            <FeatureCard key={feature.title} feature={feature} index={i} />
          ))}
        </ul>
      </Container>
    </section>
  );
}
