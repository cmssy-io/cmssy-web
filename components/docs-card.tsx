import { DocsDiagram } from "./docs-diagram";
import { ArrowRight } from "lucide-react";
import { CmssyLink } from "./cmssy-locale";
import { Container } from "./container";
import type { HeadingTag } from "@/lib/page-title";

export type Band = "paper" | "muted" | "ink";

const BAND: Record<Band, string> = {
  paper: "bg-background text-foreground py-6",
  muted: "bg-muted text-foreground py-section-tight",
  ink: "dot-grid-dark bg-ink text-paper py-section-tight",
};

const COLS: Record<string, string> = {
  "2": "@lg:grid-cols-2",
  "3": "@lg:grid-cols-2 @3xl:grid-cols-3",
  "4": "@lg:grid-cols-2 @4xl:grid-cols-4",
};

export function cardGridCols(columns: string): string {
  return COLS[columns] ?? COLS["3"];
}

export function DocsCardBand({
  band = "paper",
  heading,
  headingAs: Heading = "h2",
  description,
  children,
}: {
  band?: Band;
  fig?: string;
  eyebrow?: string;
  heading?: string;
  /** The heading's tag: the block's pageTitleTag (lib/page-title.ts). */
  headingAs?: HeadingTag;
  description?: string;
  children: React.ReactNode;
}) {
  const dark = band === "ink";
  const hasHeader = Boolean(heading || description);

  return (
    <section className={BAND[band]}>
      <Container className="@container">
        {hasHeader && (
          <div className="mb-7 flex flex-col gap-2.5">
            {heading && (
              <Heading className="font-heading text-h3 font-semibold text-balance">
                {heading}
              </Heading>
            )}
            {description && (
              <p
                className={`max-w-[62ch] ${
                  dark ? "text-paper/70" : "text-muted-foreground"
                }`}
              >
                {description}
              </p>
            )}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}

export function DocsCard({
  href,
  title,
  description,
  dark,
  footer,
}: {
  href: string;
  title: string;
  description?: string;
  footer?: string;
  dark?: boolean;
}) {
  return (
    <CmssyLink
      href={href}
      className={`group docs-tile flex min-w-0 flex-col gap-1.5 rounded-2xl border p-[18px] pb-3.5 ${
        dark
          ? "border-paper/10 bg-ink-deep text-paper"
          : "border-border bg-card text-foreground"
      }`}
    >
      {!dark && <DocsDiagram href={href}/>}
      <h3 className="font-heading text-lg font-semibold tracking-tight">{title}</h3>
      {description && (
        <p
          className={`text-sm ${dark ? "text-paper/60" : "text-muted-foreground"}`}
        >
          {description}
        </p>
      )}
      <span className="mt-auto flex items-center justify-between gap-3 pt-3">
        <span className="min-w-0 truncate font-mono text-xs opacity-70">{dark ? footer : null}</span>
        <ArrowRight
          aria-hidden="true"
          className={`size-3.5 shrink-0 transition-[color,translate] duration-[160ms] motion-reduce:transition-none motion-safe:group-hover:translate-x-0.5 ${
            dark
              ? "text-paper/50 group-hover:text-elektryk-300"
              : "text-muted-foreground group-hover:text-primary"
          }`}
        />
      </span>
    </CmssyLink>
  );
}
