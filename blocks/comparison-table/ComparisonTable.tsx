import type { BlockProps } from "@cmssy/react";
import { pageTitleTag } from "@/lib/page-title";
import { CmssyLink } from "@/components/cmssy-locale";
import { Reveal } from "@/components/motion/reveal";
import { ScrollHint } from "@/components/scroll-hint";
import { Section } from "@/components/section";
import type { comparisonTableProps } from "./block";

export default function ComparisonTable({
  content,
  context,
}: BlockProps<typeof comparisonTableProps>) {
  const {
    fig = "",
    eyebrow = "",
    heading = "",
    description = "",
    competitors = [],
    rows = [],
    footnote = "",
    linkLabel = "",
    linkUrl = "",
  } = content;

  return (
    <Section
      fig={fig}
      eyebrow={eyebrow}
      heading={heading}
      headingAs={pageTitleTag("comparison-table", content, context?.app, "h2")}
      lead={description}
    >
      <Reveal>
        <ScrollHint tone="light" className="rounded-2xl border border-border">
          <table className="w-full min-w-[760px] border-collapse bg-card text-left text-copy">
            <thead>
              <tr className="bg-ink text-paper">
                <th className="px-5 py-4 font-medium" />
                <th className="bg-elektryk-700 px-5 py-4 font-heading font-semibold">
                  cmssy
                </th>
                {competitors.map((c) => (
                  <th key={c.name} className="px-5 py-4 font-medium">
                    {c.href ? (
                      <CmssyLink
                        href={c.href}
                        className="underline decoration-paper/30 underline-offset-4 hover:decoration-paper"
                      >
                        {c.name}
                      </CmssyLink>
                    ) : (
                      c.name
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-border">
                  <td className="px-5 py-4 font-medium text-foreground">
                    {row.label}
                  </td>
                  <td className="bg-elektryk/6 px-5 py-4 font-semibold text-foreground">
                    {row.cmssy}
                  </td>
                  {(row.values ?? "").split("|").map((v, i) => (
                    <td key={i} className="px-5 py-4 text-muted-foreground">
                      {v.trim()}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollHint>
      </Reveal>
      {(footnote || (linkLabel && linkUrl)) && (
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          {footnote && (
            <p className="font-mono text-caption text-muted-foreground">
              {footnote}
            </p>
          )}
          {linkLabel && linkUrl && (
            <CmssyLink
              href={linkUrl}
              className="text-copy font-medium text-elektryk-700 hover:underline"
            >
              {linkLabel}
            </CmssyLink>
          )}
        </div>
      )}
    </Section>
  );
}
