import { FrameworkLink, QuickStart } from "./QuickStart";
import css from "./start.module.css";
import { ArrowRight, FileText } from "lucide-react";
import { CmssyLink } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { DocsSearchTrigger } from "@/components/docs-search-trigger";
import { AgentPrompt } from "@/components/agent-prompt";
import { getLucideIcon } from "@/components/get-lucide-icon";
import { groupQuickstart } from "@/lib/docs-quickstart";
import type { DocsHeroData, docsHeroProps } from "./block";
import { withStyle } from "@/lib/block-style";

function Highlighted({ text, word }: { text: string; word?: string }) {
  const needle = word?.trim();
  if (!needle) return <>{text}</>;
  const at = text.indexOf(needle);
  if (at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="text-primary">{needle}</span>
      {text.slice(at + needle.length)}
    </>
  );
}

export default function DocsHero({
  content: rawContent,
  style,
  context,
  data,
}: BlockProps<typeof docsHeroProps, DocsHeroData>) {
  const content = withStyle(rawContent, style);
  const {
    badge,
    heading,
    highlight,
    description,
    variant = "default",
    layout = "centered",
    quickLinks = [],
    showSearch = false,
    searchPlaceholder,
    commands = [],
    quickLinksHeading,
    quickLinksDescription,
    quickLinksMoreLabel,
    quickLinksMoreUrl,
  } = content;

  const bgClasses = {
    default: "bg-background",
    gradient: "bg-muted",
    minimal: "bg-background",
  };

  const dots = variant !== "minimal" && (
    <div
      className="absolute inset-0 opacity-[0.03]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
        backgroundSize: "24px 24px",
      }}
    />
  );

  if (layout === "split") {
    const paths = groupQuickstart(commands);

    return (
      <section className={bgClasses[variant]}>
        <Container className={css.layout}>
          <div className={css.intro}>
            {heading && <BlockHeading block="docs-hero" content={rawContent} context={context}
              fallback="h1" className={css.heading}>
              <Highlighted text={heading} word={highlight}/>
            </BlockHeading>}
            {description && <p className={css.description}>{description}</p>}
            {showSearch && searchPlaceholder && <DocsSearchTrigger placeholder={searchPlaceholder}/>}
            {quickLinks.length > 0 && <div className={css.frameworks}>
              {quickLinksHeading && <h2>{quickLinksHeading}</h2>}
              {quickLinksDescription && <p>{quickLinksDescription}</p>}
              <div>
                {quickLinks.map(link => <FrameworkLink key={link.title} title={link.title} href={link.url}>
                  <span>{link.title}{link.description && <small>{link.description}</small>}</span>
                  <ArrowRight size={16} aria-hidden/>
                </FrameworkLink>)}
              </div>
              {quickLinksMoreLabel && quickLinksMoreUrl &&
                <CmssyLink href={quickLinksMoreUrl}>{quickLinksMoreLabel}<ArrowRight size={15} aria-hidden/></CmssyLink>}
            </div>}
          </div>
          <QuickStart paths={paths} html={data?.pathsHtml} promptLabel={content.agentPromptLabel}
            prompt={data?.promptHtml ? <AgentPrompt html={data.promptHtml}/> : null}/>
        </Container>
      </section>
    );
  }

  return (
    <section className={`relative overflow-hidden ${bgClasses[variant]}`}>
      {dots}

      <Container className="relative py-section-tight">
        <div
          className={`max-w-3xl mx-auto text-center ${
            quickLinks.length > 0 ? "mb-12 lg:mb-16" : ""
          }`}
        >
          {badge && (
            <div className="mb-5">
              <FigEyebrow fig="" label={badge} />
            </div>
          )}

          {heading && (
            <BlockHeading
              block="docs-hero"
              content={rawContent}
              context={context}
              fallback="h1"
              className="mb-5 font-heading text-h2 font-semibold text-foreground text-balance"
            >
              <Highlighted text={heading} word={highlight} />
            </BlockHeading>
          )}

          {description && (
            <p className="mx-auto max-w-2xl text-lead text-muted-foreground">
              {description}
            </p>
          )}

          {showSearch && searchPlaceholder && (
            <div className="mt-8 flex justify-center">
              <DocsSearchTrigger placeholder={searchPlaceholder} />
            </div>
          )}
          <AgentPrompt html={data?.promptHtml} className="mx-auto mt-8 text-left" />
        </div>

        {quickLinks.length > 0 && (
          <div
            className={`grid gap-5 max-w-4xl mx-auto ${
              quickLinks.length <= 2
                ? "md:grid-cols-2"
                : quickLinks.length === 3
                  ? "md:grid-cols-3"
                  : "md:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {quickLinks.map((link, index) => {
              const Icon = getLucideIcon(link.icon, FileText);

              return (
                <CmssyLink
                  key={index}
                  href={link.url}
                  className="group docs-tile flex flex-col rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="rounded-lg bg-muted p-2 text-foreground">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="min-w-0 break-words font-heading font-semibold">{link.title}</h3>
                    <ArrowRight
                      aria-hidden="true"
                      className="ml-auto size-4 shrink-0 text-muted-foreground transition-[color,translate] duration-[160ms] motion-reduce:transition-none group-hover:text-primary motion-safe:group-hover:translate-x-0.5"
                    />
                  </div>
                  {link.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {link.description}
                    </p>
                  )}
                </CmssyLink>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
