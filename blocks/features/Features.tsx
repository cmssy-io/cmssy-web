import { exampleCopy } from "./example-copy";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { Offers } from "./Offers";
import { MagazineLab } from "./MagazineLab";
import { FeatureTour, Directory } from "./FeatureTour";
import { FeatureCard } from "./FeatureCard";
import type { featuresProps } from "./block";
import css from "./features.module.css";

export default function Features({ content, context }: BlockProps<typeof featuresProps>) {
  const { fig = "", eyebrow = "", heading, headingHighlight, description, features = [] } = content;
  const homepage = (!content.presentation || content.presentation === "Grid") && fig.replace(/^fig\s*/i, "") === "4.0";
  const title = [heading, headingHighlight].filter(Boolean).join(" ");
  return (
    <section id={content.anchor || (homepage ? "features" : undefined)}
      className={content.presentation === "Tour" || content.presentation === "Directory" || content.presentation === "Services" ? css.chapter : "bg-muted py-section text-foreground"}>
      <Container>
        <FigEyebrow fig={fig} label={eyebrow} />
        <div className="mt-4 grid items-end gap-4 lg:grid-cols-[1.65fr_1fr] lg:gap-16">
          <BlockHeading block="features" content={content} context={context}
            className="font-heading text-h2 font-semibold text-balance">
            {title}
          </BlockHeading>
          {description && <p className="text-lead text-muted-foreground">{description}</p>}
        </div>
        {content.presentation === "Services" ? (
          <Offers items={features} offer={content.offer} />
        ) : content.presentation === "Lab" && content.lab ? (
          <MagazineLab key={context?.locale?.current} lab={content.lab} articles={features} />
        ) : content.presentation === "Tour" ? <FeatureTour items={features} playback={content.playback}/> :
        content.presentation === "Directory" ? <Directory items={features}/> :
        <ul className={css.grid} data-layout={content.presentation}>
          {features.map((feature, i) => (
            <FeatureCard copy={exampleCopy(feature, context)} key={feature.title} feature={feature} index={i} />
          ))}
        </ul>}
      </Container>
    </section>
  );
}
