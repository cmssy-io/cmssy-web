import { diagrams, DocsDiagram } from "./docs-diagram";
import {
  ArrowUpRight, Bell, Blocks, BookOpen, Bot, Code, DatabaseZap, Download,
  FileCode2, Files, FileText, Fingerprint, Gauge, GitBranch, History, Key, KeyRound,
  LayoutGrid, Lightbulb, ListChecks, Mail, MessageSquare, Network, Palette,
  Rocket, ScrollText, Settings, Shield, Sparkles, UserCheck, Users,
} from "lucide-react";
import { FigEyebrow } from "./fig-eyebrow";
import css from "./docs-card.module.css";

import { CmssyLink } from "./cmssy-locale";
import { Container } from "./container";
import type { HeadingTag } from "@/lib/page-title";

const icons: Record<string, typeof BookOpen> = {
  Bell, Blocks, BookOpen, Bot, Code, DatabaseZap, Download, FileCode2, Files,
  FileText, Fingerprint, Gauge, GitBranch, History, Key, KeyRound, LayoutGrid,
  Lightbulb, ListChecks, Mail, MessageSquare, Network, Palette, Rocket, ScrollText,
  Settings, Shield, Sparkles, UserCheck, Users,
};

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
  fig,
  eyebrow,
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
  const hasHeader = Boolean(heading || description || fig || eyebrow);

  return (
    <section className={BAND[band]}>
      <Container className="@container">
        {hasHeader && (
          <div className="mb-7 flex flex-col gap-2.5">
            <FigEyebrow fig={fig ?? ""} label={eyebrow ?? ""} dark={dark} />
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
  icon,
  headingAs: Title = "h3",
  title,
  description,
  dark,
  footer,
}: {
  href: string;
  icon?: string;
  headingAs?: "h2" | "h3";
  title: string;
  description?: string;
  footer?: string;
  dark?: boolean;
}) {
  const name = icon?.trim() ?? "";
  const Icon = Object.prototype.hasOwnProperty.call(icons, name) ? icons[name] : BookOpen;
  const illustrated = diagrams.includes(name);

  return (
    <CmssyLink href={href} className={css.card} data-ink={dark} data-illustrated={illustrated}>
      {illustrated ? (
        <DocsDiagram name={name} />
      ) : (
        <div className={css.symbol} aria-hidden="true"><Icon size={22} strokeWidth={1.7}/></div>
      )}
      <ArrowUpRight className={css.arrow} size={19} aria-hidden="true"/>
      <Title>{title}</Title>
      {description && <p>{description}</p>}
      {dark && footer && <code aria-hidden={footer === title || undefined}>{footer}</code>}
    </CmssyLink>
  );
}
