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
        <Container className="py-10 lg:py-14">
          <div className="max-w-[44rem]">
            {heading && (
              <BlockHeading
                block="docs-hero"
                content={rawContent}
                context={context}
                fallback="h1"
                className="docs-title"
              >
                <Highlighted text={heading} word={highlight} />
              </BlockHeading>
            )}
            {description && <p className="docs-lead mt-4">{description}</p>}
            {showSearch && searchPlaceholder && (
              <div className="mt-6 max-w-md">
                <DocsSearchTrigger placeholder={searchPlaceholder} />
              </div>
            )}
          </div>
          <AgentPrompt html={data?.promptHtml} className="mt-6" />

          {paths.length > 0 && (
            <div className="mt-10 grid gap-4 lg:grid-cols-3">
              {paths.map((path, index) => {
                const html = data?.pathsHtml?.[index];
                const command = path.commands[path.runners[0] ?? ""] ?? "";
                return (
                  <div
                    key={path.label || index}
                    className={`docs-path flex min-w-0 flex-col rounded-lg border bg-card p-5 ${
                      index === 0 ? "border-primary/60" : "border-border"
                    }`}
                  >
                    {path.label && (
                      <h2 className="font-heading text-lg font-semibold text-foreground">
                        {path.label}
                      </h2>
                    )}
                    {html ? (
                      <div
                        className="mt-3"
                        dangerouslySetInnerHTML={{ __html: html }}
                      />
                    ) : (
                      <pre className="mt-3 overflow-x-auto rounded-lg bg-muted p-3 font-mono text-sm">
                        <code>{command}</code>
                      </pre>
                    )}
                    {path.note && (
                      <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">
                        {path.note}
                      </p>
                    )}
                    {path.noteLabel && path.noteUrl && (
                      <CmssyLink
                        href={path.noteUrl}
                        className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium text-primary hover:underline"
                      >
                        {path.noteLabel}
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </CmssyLink>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {quickLinks.length > 0 && (
            <div className="mt-12">
              {quickLinksHeading && (
                <h2 className="font-heading text-xl font-semibold text-foreground">
                  {quickLinksHeading}
                </h2>
              )}
              {quickLinksDescription && (
                <p className="mt-1 max-w-[44rem] text-[15px] text-foreground/80">
                  {quickLinksDescription}
                </p>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {quickLinks.map((link, index) => (
                  <CmssyLink
                    key={index}
                    href={link.url}
                    className="group docs-tile flex flex-col gap-1 rounded-lg border border-border bg-card p-4"
                  >
                    <span className="flex items-center justify-between gap-2 font-heading font-semibold text-foreground">
                      <span className="min-w-0">{link.title}</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-muted-foreground transition-[color,translate] duration-[160ms] motion-reduce:transition-none group-hover:text-primary motion-safe:group-hover:translate-x-0.5"
                      />
                    </span>
                    {link.description && (
                      <span className="text-small text-muted-foreground">
                        {link.description}
                      </span>
                    )}
                  </CmssyLink>
                ))}
              </div>
              {quickLinksMoreLabel && quickLinksMoreUrl && (
                <CmssyLink
                  href={quickLinksMoreUrl}
                  className="mt-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {quickLinksMoreLabel}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </CmssyLink>
              )}
            </div>
          )}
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
