import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { Reveal } from "@/components/motion/reveal";
import type { contactProps } from "./block";
import { ContactForm } from "./ContactForm";
import css from "./brief.module.css";
import { InfoCard } from "./InfoCard";

export default function Contact({
  content,
  context,
  advanced = {},
}: BlockProps<typeof contactProps>) {
  const {
    badgeText,
    heading,
    headingHighlight,
    description,
    infoCards,
    showQuote,
    quoteText,
    quoteAuthor,
    submitLoadingText,
    successHeading,
  } = content;
  const { formId, headingLevel } = advanced as {
    formId?: string;
    headingLevel?: string;
  };
  // The page-wide one-h1 rule decides on a rendered page; the manual level
  // only applies where the route made no pick (the editor). See BlockHeading.
  const fallbackLevel = headingLevel === "h2" ? "h2" : "h1";

  const formDef = formId ? (context?.forms?.[formId] ?? null) : null;

  const hasQuote = showQuote && quoteText;

  return (
    <section id={content.anchor || undefined} className={content.brief ? css.brief : "bg-background py-section text-foreground"}>
      <Container className={content.brief ? css.layout : undefined}>
        <div className="flex flex-col items-start gap-4">
          {badgeText && (
            <Reveal>
              <FigEyebrow fig="" label={badgeText} />
            </Reveal>
          )}
          {(heading || headingHighlight) && (
            <Reveal index={1}>
              <BlockHeading
                block="contact"
                content={content}
                context={context}
                fallback={fallbackLevel}
                className={content.brief ? css.title : "max-w-[20ch] font-heading text-display font-semibold text-balance"}
              >
                {heading}{" "}
                {headingHighlight && (
                  <span className="text-elektryk">{headingHighlight}</span>
                )}
              </BlockHeading>
            </Reveal>
          )}
          {description && (
            <Reveal index={2}>
              <p className="max-w-[62ch] text-lead text-muted-foreground">
                {description}
              </p>
            </Reveal>
          )}
        </div>

        <div className={content.brief ? "contents" : "mt-12 grid gap-12 lg:grid-cols-5 lg:gap-16"}>
          <div className={content.brief ? css.info : "space-y-8 lg:col-span-2"}>
            <div className="space-y-6">
              {(
                (infoCards ?? []) as Array<{
                  icon?: string;
                  title?: string;
                  description?: string;
                }>
              ).map((card, index) => (
                <InfoCard
                  key={index}
                  icon={card.icon}
                  linkEmail={content.brief}
                  title={card.title}
                  description={card.description}
                  index={index}
                />
              ))}
            </div>

            {hasQuote && (
              <figure className="hidden border-t border-border pt-8 lg:block">
                <blockquote className="font-heading text-body leading-relaxed text-foreground">
                  &ldquo;{quoteText}&rdquo;
                </blockquote>
                {quoteAuthor && (
                  <figcaption className="mt-3 font-mono text-caption text-muted-foreground">
                    - {quoteAuthor}
                  </figcaption>
                )}
              </figure>
            )}
          </div>

          <div className={content.brief ? css.form : "lg:col-span-3"}>
            <div className="rounded-2xl border border-border bg-card p-6 text-card-foreground sm:p-8">
              {formDef?.fields?.length && formId ? (
                <ContactForm
                  serviceAnchor={content.brief ? content.anchor : undefined}
                  formDef={formDef}
                  formId={formId}
                  locale={context?.locale?.current}
                  fallbackSubmit={content.fallbackSubmit}
                  fallbackSuccess={content.fallbackSuccess}
                  fallbackError={content.fallbackError}
                  successHeading={successHeading ?? ""}
                  submitLoadingText={submitLoadingText ?? ""}
                />
              ) : (
                <p className="py-8 text-center text-muted-foreground">
                  {content.missingForm}
                </p>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
